/**
 * Preview / demo mode.
 *
 * When NEXT_PUBLIC_PREVIEW_MODE is "true" (or "1"), the CRM is a
 * view-only showcase: every page reads the seeded demo data, but all
 * write actions (add/edit/delete leads, deals, emails, tickets, chat…)
 * are blocked so a live demo can't be broken by clicking around.
 *
 * NEXT_PUBLIC_ is intentional — the flag is read by client components
 * (buttons, dialogs) as well as server code, so the UI can disable the
 * controls instead of only failing at submit time.
 */
export function isPreviewMode(): boolean {
  const v = process.env.NEXT_PUBLIC_PREVIEW_MODE;
  return v === "true" || v === "1";
}

/** Standard message returned by any blocked write action. */
export const PREVIEW_BLOCKED_MESSAGE =
  "This is a read-only preview of AuroraCRM. Changes are disabled — book a demo to see the full product in action.";

/**
 * Returns true when a write is allowed. Every mutating server action
 * calls this first so the preview mode cannot be bypassed by crafting
 * a request. In preview mode the call is refused (fail-closed).
 */
export function allowWrite(): boolean {
  return !isPreviewMode();
}
