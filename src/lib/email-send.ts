// Shared email delivery via Resend (RESEND_API_KEY).
// Used by the welcome-email automation, manual sends, and retries.

export interface SendResult {
  ok: boolean;
  status: "sent" | "queued" | "failed";
  error?: string;
  /** Provider message id returned by Resend on success. */
  providerId?: string;
}

// Resend accepts either "Name <address>" or a bare address.
const FROM_ADDRESS =
  process.env.EMAIL_FROM_ADDRESS ?? "AuroraCRM <onboarding@resend.dev>";

/**
 * Reports whether real delivery is possible right now. The Email Center
 * surfaces this so it's obvious why emails are (or aren't) going out.
 */
export function getEmailDeliveryConfig() {
  const hasKey = Boolean(process.env.RESEND_API_KEY);
  const from = FROM_ADDRESS;
  const usingSandbox = /onboarding@resend\.dev/i.test(from);
  const demoMode = process.env.EMAIL_MODE === "demo";
  const testRecipient = process.env.EMAIL_TEST_RECIPIENT?.trim() ?? "";
  return {
    configured: hasKey,
    from,
    usingSandbox,
    demoMode,
    testRecipient,
    // onboarding@resend.dev only delivers to the Resend account owner's
    // email — customers will never receive it.
    warning: !hasKey
      ? "RESEND_API_KEY is not set, so nothing is sent. Emails stay queued until a key is added."
      : demoMode && testRecipient
        ? `Demo mode is ON — every email is redirected to ${testRecipient} (real customers are not emailed).`
        : usingSandbox
          ? "Sending from onboarding@resend.dev: Resend only delivers these to your own Resend account email. Set EMAIL_FROM_ADDRESS to an address on a verified domain so customers receive them."
          : null,
  };
}

/**
 * Sends an email through Resend when configured; otherwise reports
 * "queued" so the Email Center shows it as pending and it can be
 * retried once the key / verified domain is set up.
 */
export async function deliverEmail(
  to: string,
  subject: string,
  text: string
): Promise<SendResult> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return {
      ok: false,
      status: "queued",
      error: "RESEND_API_KEY is not configured — email kept in the queue.",
    };
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(resendKey);
    // Demo/testing mode: never email real customers — redirect every
    // message to EMAIL_TEST_RECIPIENT so the flow can be verified safely.
    const demoMode = process.env.EMAIL_MODE === "demo";
    const testRecipient = process.env.EMAIL_TEST_RECIPIENT?.trim();
    const actualTo = demoMode && testRecipient ? testRecipient : to;
    const actualSubject =
      demoMode && testRecipient && actualTo !== to
        ? `[TEST → ${to}] ${subject}`
        : subject;

    const { data, error } = await resend.emails.send({
      // Must be a domain verified in your Resend account. With
      // onboarding@resend.dev you can only send TO your own account
      // email — set EMAIL_FROM_ADDRESS to a verified domain to email
      // any customer.
      from: FROM_ADDRESS,
      to: actualTo,
      replyTo: process.env.EMAIL_REPLY_TO?.trim() || undefined,
      subject: actualSubject,
      text,
    });
    if (error) {
      return { ok: false, status: "failed", error: error.message };
    }
    return { ok: true, status: "sent", providerId: data?.id };
  } catch (err) {
    return {
      ok: false,
      status: "failed",
      error: err instanceof Error ? err.message : "Unknown send error",
    };
  }
}

// Backwards-compatible aliases used by older call sites.
export const sendViaResend = deliverEmail;
export const sendEmailViaResend = deliverEmail;
