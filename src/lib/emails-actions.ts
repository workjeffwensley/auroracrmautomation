"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "./supabase/server";
import { deliverEmail } from "./email-send";
import { allowWrite, PREVIEW_BLOCKED_MESSAGE } from "./preview";

export interface ActionState {
  error?: string;
  success?: boolean;
}

const templateSchema = z.object({
  name: z.string().min(1, "Template name is required").max(120),
  subject: z.string().min(1, "Subject is required").max(200),
  body: z.string().min(1, "Body is required").max(10_000),
});

const sendSchema = z.object({
  contact_id: z.string().min(1, "Choose a recipient"),
  subject: z.string().min(1, "Subject is required").max(200),
  body: z.string().min(1, "Body is required").max(10_000),
});

const followUpSchema = z.object({
  contact_id: z.string().min(1, "Choose a contact"),
  subject: z.string().min(1, "Subject is required").max(200),
  due_at: z.string().min(1, "Due date is required"),
});

export async function createTemplate(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = templateSchema.safeParse({
    name: formData.get("name"),
    subject: formData.get("subject"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("email_templates")
    .insert(parsed.data);

  if (error) return { error: `Failed to save template: ${error.message}` };

  revalidatePath("/emails");
  return { success: true };
}

export async function deleteTemplate(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const id = String(formData.get("templateId") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("email_templates").delete().eq("id", id);
  revalidatePath("/emails");
}

export async function sendEmail(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = sendSchema.safeParse({
    contact_id: formData.get("contact_id"),
    subject: formData.get("subject"),
    body: formData.get("body"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  const { data: contact, error: contactError } = await supabase
    .from("contacts")
    .select("id, email")
    .eq("id", parsed.data.contact_id)
    .single();

  if (contactError || !contact) {
    return { error: "Recipient not found" };
  }
  if (!contact.email) {
    return { error: "This contact has no email address" };
  }

  // Real delivery via Resend when configured; otherwise it's logged
  // as "queued" in the Email Center (and can be retried there).
  const { status } = await deliverEmail(
    contact.email,
    parsed.data.subject,
    parsed.data.body
  );

  const { error } = await supabase.from("email_logs").insert({
    contact_id: parsed.data.contact_id,
    to_email: contact.email,
    subject: parsed.data.subject,
    body: parsed.data.body,
    status,
  });

  if (error) return { error: `Failed to send email: ${error.message}` };

  revalidatePath("/emails");
  return { success: true };
}

// Retry a queued or failed email (e.g. a welcome email that was held
// while the Resend API key was not yet configured). Re-sends the exact
// subject/body recorded in the log and updates the log status.
export async function retryEmail(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const logId = String(formData.get("emailLogId") ?? "");
  if (!logId) return;

  const supabase = await createClient();
  const { data: log } = await supabase
    .from("email_logs")
    .select("id, to_email, subject, body, contact_id")
    .eq("id", logId)
    .single();

  if (!log?.to_email) return;

  const { status } = await deliverEmail(log.to_email, log.subject, log.body);

  await supabase
    .from("email_logs")
    .update({ status })
    .eq("id", logId);

  revalidatePath("/emails");
}

// Re-sends every queued/failed email in one go and reports the result.
// Returns a short human-readable summary for the Email Center toast.
export async function retryAllQueuedEmails(): Promise<{
  attempted: number;
  sent: number;
  failed: number;
  queued: number;
}> {
  if (!allowWrite()) {
    return { attempted: 0, sent: 0, failed: 0, queued: 0 };
  }
  const supabase = await createClient();
  const { data: logs } = await supabase
    .from("email_logs")
    .select("id, to_email, subject, body")
    .in("status", ["queued", "failed"])
    .limit(100);

  const result = { attempted: 0, sent: 0, failed: 0, queued: 0 };

  for (const log of logs ?? []) {
    result.attempted += 1;
    const { status } = await deliverEmail(log.to_email, log.subject, log.body);
    await supabase.from("email_logs").update({ status }).eq("id", log.id);
    if (status === "sent") result.sent += 1;
    else if (status === "failed") result.failed += 1;
    else result.queued += 1;
  }

  revalidatePath("/emails");
  return result;
}

// Sends a test email right now and records it in the log, so you can
// confirm delivery end-to-end (beyond the Email Center status).
export async function sendTestEmail(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = z
    .object({ to: z.string().trim().email("Enter a valid email address") })
    .safeParse({ to: formData.get("to") });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid email" };
  }

  const subject = "AuroraCRM email test";
  const body =
    "This is a test email sent from AuroraCRM. If you received it, " +
    "your email delivery setup is working.";

  const result = await deliverEmail(parsed.data.to, subject, body);
  if (!result.ok) {
    if (result.status === "queued") {
      return {
        error: `Not sent — ${result.error}`,
      };
    }
    return {
      error: `Resend rejected the email: ${result.error ?? "unknown error"}`,
    };
  }

  const supabase = await createClient();
  await supabase.from("email_logs").insert({
    contact_id: null,
    to_email: parsed.data.to,
    subject,
    body,
    status: "sent",
  });

  revalidatePath("/emails");
  return { success: true };
}

export async function createFollowUp(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = followUpSchema.safeParse({
    contact_id: formData.get("contact_id"),
    subject: formData.get("subject"),
    due_at: formData.get("due_at"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("follow_ups").insert({
    contact_id: parsed.data.contact_id,
    subject: parsed.data.subject,
    due_at: new Date(parsed.data.due_at).toISOString(),
    status: "pending",
  });

  if (error) return { error: `Failed to schedule follow-up: ${error.message}` };

  revalidatePath("/emails");
  return { success: true };
}

export async function sendFollowUpNow(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const id = String(formData.get("followUpId") ?? "");
  if (!id) return;

  const supabase = await createClient();

  const { data: followUp } = await supabase
    .from("follow_ups")
    .select("id, contact_id, subject, contact:contacts!follow_ups_contact_id_fkey(email)")
    .eq("id", id)
    .single();

  if (!followUp || !followUp.contact) return;

  const contact = followUp.contact as unknown as { email: string | null };
  if (!contact.email) return;

  const { status } = await deliverEmail(
    contact.email,
    followUp.subject,
    `Following up: ${followUp.subject}`
  );

  await supabase.from("email_logs").insert({
    contact_id: followUp.contact_id,
    to_email: contact.email,
    subject: followUp.subject,
    body: `Following up: ${followUp.subject}`,
    status,
  });

  // Only close the follow-up if the email actually went out.
  if (status === "sent") {
    await supabase.from("follow_ups").update({ status: "sent" }).eq("id", id);
  }

  revalidatePath("/emails");
}

export async function cancelFollowUp(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const id = String(formData.get("followUpId") ?? "");
  if (!id) return;

  const supabase = await createClient();
  await supabase.from("follow_ups").update({ status: "cancelled" }).eq("id", id);
  revalidatePath("/emails");
}
