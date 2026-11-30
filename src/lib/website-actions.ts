"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "./supabase/server";
import { deliverEmail } from "./email-send";
import { allowWrite, PREVIEW_BLOCKED_MESSAGE } from "./preview";

const inquirySchema = z.object({
  full_name: z.string().min(1, "Full name is required").max(120),
  email: z.string().email("A valid email address is required").max(200),
  company_name: z.string().max(120).or(z.literal("")),
  phone: z.string().max(40).or(z.literal("")),
  source: z.string().min(1, "Please choose how you found us").max(80),
  // AI assessment inputs — willingness to purchase + context
  willing_to_purchase: z.enum(["yes", "no", "maybe"]),
  purchase_timeline: z.enum(["immediately", "1_month", "3_months", "6_months", "just_researching"]),
  budget_range: z.string().max(80).or(z.literal("")),
  interest_notes: z.string().max(500).or(z.literal("")),
});

export interface InquiryState {
  error?: string;
  success?: boolean;
  submittedAt?: string;
  aiScore?: number;
  aiSummary?: string;
}

export async function submitInquiry(
  _prev: InquiryState,
  formData: FormData
): Promise<InquiryState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = inquirySchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    company_name: formData.get("company_name"),
    phone: formData.get("phone"),
    source: formData.get("source"),
    willing_to_purchase: formData.get("willing_to_purchase"),
    purchase_timeline: formData.get("purchase_timeline"),
    budget_range: formData.get("budget_range"),
    interest_notes: formData.get("interest_notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  // 1. Contact record (upsert on email so repeat visitors don't duplicate).
  const { data: contact, error: contactError } = await supabase
    .from("contacts")
    .upsert(
      {
        full_name: parsed.data.full_name,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        company_name: parsed.data.company_name || null,
      },
      { onConflict: "email" }
    )
    .select("id")
    .single();

  if (contactError || !contact) {
    return { error: `Could not save your details: ${contactError?.message}` };
  }

  // 2. New lead — status "new", source = inquiry source,
  //    created_at (submission date & time) defaults to now().
  const { error: leadError } = await supabase.from("leads").insert({
    contact_id: contact.id,
    source: parsed.data.source,
    status: "new",
  });

  if (leadError) {
    return { error: `Could not create your inquiry: ${leadError.message}` };
  }

  const { data: leadRow } = await supabase
    .from("leads")
    .select("id")
    .eq("contact_id", contact.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  revalidatePath("/leads");
  revalidatePath("/dashboard");

  // ---------------------------------------------------------------
  // AI Purchase-Intent Assessment
  // Runs only when the customer says they are willing to purchase.
  // Result (0-100 score + summary) is saved on the lead row so it
  // shows up in the Leads management module's "AI Score" column.
  // ---------------------------------------------------------------
  let aiScore: number | undefined;
  let aiSummary: string | undefined;

  if (parsed.data.willing_to_purchase !== "no") {
    const apiKey = process.env.OPENAI_API_KEY;
    if (apiKey && leadRow) {
      try {
        const { default: OpenAI } = await import("openai");
        const client = new OpenAI({ apiKey });

        const completion = await client.chat.completions.create({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                'You are a B2B sales qualification analyst. Assess the buyer\'s purchase intent from 0 (no intent) to 100 (ready to buy now). Respond ONLY with JSON: {"score": <integer 0-100>, "summary": "<one short sentence explaining the score>"}.',
            },
            {
              role: "user",
              content: `Inquiry submission:\nName: ${parsed.data.full_name}\nCompany: ${parsed.data.company_name || "not provided"}\nEmail: ${parsed.data.email}\nPhone: ${parsed.data.phone || "not provided"}\nFound us via: ${parsed.data.source}\nWilling to purchase: ${parsed.data.willing_to_purchase}\nPurchase timeline: ${parsed.data.purchase_timeline}\nBudget range: ${parsed.data.budget_range || "not provided"}\nWhat they are interested in: ${parsed.data.interest_notes || "not provided"}`,
            },
          ],
          max_tokens: 120,
        });

        const raw = completion.choices[0]?.message?.content ?? "{}";
        const parsedAi = JSON.parse(raw) as { score?: number; summary?: string };
        aiScore = Math.max(0, Math.min(100, Math.round(Number(parsedAi.score ?? 0))));
        aiSummary = parsedAi.summary ?? "";
      } catch {
        // Fall through to the heuristic score below.
      }
    }

    // Heuristic fallback so a score is ALWAYS produced even when
    // OPENAI_API_KEY is missing or the AI call fails.
    if (aiScore === undefined) {
      const timelineScores: Record<string, number> = {
        immediately: 40,
        "1_month": 30,
        "3_months": 20,
        "6_months": 10,
        just_researching: 5,
      };
      let s = 15; // base for "maybe"
      if (parsed.data.willing_to_purchase === "yes") s = 30;
      s += timelineScores[parsed.data.purchase_timeline] ?? 0;
      if (parsed.data.budget_range) s += 15;
      if (parsed.data.interest_notes) s += 10;
      if (parsed.data.company_name) s += 5;
      if (parsed.data.phone) s += 5;
      if (parsed.data.source === "Referral") s += 10;
      aiScore = Math.min(100, s);
      aiSummary =
        parsed.data.willing_to_purchase === "yes" && parsed.data.purchase_timeline === "immediately"
          ? "High intent: ready to buy now based on stated timeline."
          : "Moderate intent based on stated purchase plans.";
    }

    if (leadRow) {
      await supabase
        .from("leads")
        .update({ score: aiScore, score_summary: aiSummary })
        .eq("id", leadRow.id);
    }
  }

  // ---------------------------------------------------------------
  // Email automation — send a real welcome email to every customer
  // who submits an inquiry, via Resend (RESEND_API_KEY).
  // If the key isn't configured yet the email is kept as "queued"
  // in the Email Center and can be retried with one click.
  // ---------------------------------------------------------------
  const firstName = parsed.data.full_name.split(" ")[0];
  const subject = `Welcome to AuroraCRM, ${firstName}!`;
  const body =
    `Hi ${firstName},\n\n` +
    `Thank you for reaching out through our website! ` +
    `We've received your inquiry and one of our team members will get back to you shortly.\n\n` +
    `In the meantime, feel free to reply to this email with any questions.\n\n` +
    `Best regards,\nThe AuroraCRM Team`;

  const { status: emailStatus } = await deliverEmail(
    parsed.data.email,
    subject,
    body
  );

  await supabase.from("email_logs").insert({
    contact_id: contact.id,
    to_email: parsed.data.email,
    subject,
    body,
    status: emailStatus,
  });
  revalidatePath("/emails");

  return {
    success: true,
    submittedAt: new Date().toISOString(),
    aiScore,
    aiSummary,
  };
}
