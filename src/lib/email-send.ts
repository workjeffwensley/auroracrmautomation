// Shared email delivery via Resend (RESEND_API_KEY).
// Used by the welcome-email automation, manual sends, and retries.

export interface SendResult {
  ok: boolean;
  status: "sent" | "queued" | "failed";
  error?: string;
  /** Provider message id returned by Resend on success. */
  providerId?: string;
}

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
  return {
    configured: hasKey,
    from,
    usingSandbox,
    // onboarding@resend.dev only delivers to the Resend account owner's
    // email — customers will never receive it.
    warning: !hasKey
      ? "RESEND_API_KEY is not set, so nothing is sent. Emails stay queued until a key is added."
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
export async function sendViaResend(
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
    const { data, error } = await resend.emails.send({
      // Must be a domain verified in your Resend account. With
      // onboarding@resend.dev you can only send TO your own account
      // email — set EMAIL_FROM_ADDRESS to a verified domain to email
      // any customer.
      from: FROM_ADDRESS,
      to,
      subject,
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
