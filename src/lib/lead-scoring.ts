"use server";

import { z } from "zod";
import { createClient } from "./supabase/server";

const scoreSchema = z.object({ leadId: z.string().uuid() });

export interface ScoreResult {
  error?: string;
  score?: number;
  summary?: string;
}

/**
 * AI lead scoring — sends the lead's profile to OpenAI and returns a
 * 0-100 score with a one-line rationale, persisted to the lead row.
 */
export async function scoreLeadWithAI(
  _prev: ScoreResult,
  formData: FormData
): Promise<ScoreResult> {
  const parsed = scoreSchema.safeParse({ leadId: formData.get("leadId") });
  if (!parsed.success) return { error: "Invalid lead" };

  const supabase = await createClient();
  const { data: lead, error: fetchError } = await supabase
    .from("leads")
    .select(
      `status, source,
       contact:contacts!leads_contact_id_fkey(full_name, email, phone, company_name)`
    )
    .eq("id", parsed.data.leadId)
    .single();

  if (fetchError || !lead) return { error: "Lead not found" };
  const contactRows = lead.contact as unknown as
    | {
        full_name: string;
        email: string | null;
        phone: string | null;
        company_name: string | null;
      }[]
    | null;
  const contact = contactRows?.[0] ?? null;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { error: "OPENAI_API_KEY is not configured" };
  }

  let result: { score: number; summary: string };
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
            "You are a B2B sales analyst. Score the lead from 0 (poor) to 100 (excellent) based on fit, completeness of contact info, and buying signals. Respond with JSON: {\"score\": <integer 0-100>, \"summary\": \"<one short sentence rationale>\"}.",
        },
        {
          role: "user",
          content: `Lead profile:\nName: ${contact?.full_name ?? "unknown"}\nCompany: ${contact?.company_name ?? "unknown"}\nEmail: ${contact?.email ?? "missing"}\nPhone: ${contact?.phone ?? "missing"}\nSource: ${lead.source ?? "unknown"}\nStatus: ${lead.status}`,
        },
      ],
      max_tokens: 120,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsedAi = JSON.parse(raw) as { score?: number; summary?: string };
    const score = Math.max(0, Math.min(100, Math.round(Number(parsedAi.score ?? 0))));
    result = { score, summary: parsedAi.summary ?? "" };
  } catch (err) {
    return {
      error: err instanceof Error ? `AI scoring failed: ${err.message}` : "AI scoring failed",
    };
  }

  const { error: updateError } = await supabase
    .from("leads")
    .update({ score: result.score })
    .eq("id", parsed.data.leadId);

  if (updateError) return { error: `Failed to save score: ${updateError.message}` };

  return { score: result.score, summary: result.summary };
}
