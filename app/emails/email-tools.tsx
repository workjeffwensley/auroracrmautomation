"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import {
  sendTestEmail,
  retryAllQueuedEmails,
  type ActionState,
} from "../../src/lib/emails-actions";
import { CheckCircle2, AlertTriangle, Send, RefreshCw, MailCheck } from "lucide-react";
import { isPreviewMode, PREVIEW_BLOCKED_MESSAGE } from "../../src/lib/preview";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function TestSendButton() {
  const { pending } = useFormStatus();
  const preview = isPreviewMode();
  return (
    <button
      type="submit"
      disabled={pending || preview}
      title={preview ? PREVIEW_BLOCKED_MESSAGE : undefined}
      className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Send className="h-3.5 w-3.5" />
      {pending ? "Sending…" : "Send test email"}
    </button>
  );
}

export default function EmailAutomationTools({
  delivery,
  queuedCount,
}: {
  delivery: {
    configured: boolean;
    from: string;
    usingSandbox: boolean;
    warning: string | null;
    demoMode?: boolean;
    testRecipient?: string;
  };
  queuedCount: number;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    sendTestEmail,
    {}
  );
  const [retrying, startRetry] = useTransition();
  const [retrySummary, setRetrySummary] = useState<string | null>(null);
  const preview = isPreviewMode();

  function handleRetryAll() {
    startRetry(async () => {
      const r = await retryAllQueuedEmails();
      if (r.attempted === 0) {
        setRetrySummary("Nothing queued — every email has already been delivered.");
      } else {
        setRetrySummary(
          `Tried ${r.attempted}: ${r.sent} sent, ${r.failed} failed, ${r.queued} still queued.`
        );
      }
    });
  }

  const ready = delivery.configured && !delivery.usingSandbox;

  return (
    <div className="card p-6">
      <div className="mb-4 flex items-center gap-2">
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${ready ? "bg-emerald-500/20" : "bg-amber-500/20"
            }`}
        >
          {ready ? (
            <MailCheck className="h-4 w-4 text-emerald-300" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-300" />
          )}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Email automation</h2>
          <p className="text-[11px] text-white/40">
            Test real delivery and flush anything stuck in the queue
          </p>
        </div>
        <span
          className={`ml-auto rounded-full border px-3 py-1 text-[11px] ${delivery.demoMode
              ? "border-sky-400/30 bg-sky-500/10 text-sky-300"
              : ready
                ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                : "border-amber-400/30 bg-amber-500/10 text-amber-300"
            }`}
        >
          {delivery.demoMode
            ? "Demo mode"
            : ready
              ? "Live delivery"
              : delivery.configured
                ? "Sandbox only"
                : "Not configured"}
        </span>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
          <p className="text-white/40">Provider key</p>
          <p className={`mt-1 font-medium ${delivery.configured ? "text-emerald-300" : "text-red-300"}`}>
            {delivery.configured ? "RESEND_API_KEY set" : "RESEND_API_KEY missing"}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
          <p className="text-white/40">From address</p>
          <p className="mt-1 truncate font-medium text-white/80" title={delivery.from}>
            {delivery.from}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
          <p className="text-white/40">Stuck in queue</p>
          <p className={`mt-1 font-medium ${queuedCount > 0 ? "text-amber-300" : "text-emerald-300"}`}>
            {queuedCount} email{queuedCount === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {delivery.warning && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{delivery.warning}</span>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <form action={formAction} className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-[11px] text-white/40">
              Send a test email to
            </label>
            <input
              name="to"
              type="email"
              required
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>
          <TestSendButton />
        </form>

        <button
          type="button"
          onClick={handleRetryAll}
          disabled={retrying || preview}
          title={preview ? PREVIEW_BLOCKED_MESSAGE : undefined}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-teal-400/30 bg-teal-500/10 px-4 py-2 text-sm text-teal-300 transition-colors hover:bg-teal-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
          {retrying ? "Retrying…" : "Retry all queued"}
        </button>
      </div>

      {state.success && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Test email accepted by the provider — check the inbox (and spam).
        </p>
      )}
      {state.error && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-red-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          {state.error}
        </p>
      )}
      {retrySummary && (
        <p className="mt-3 text-xs text-white/60">{retrySummary}</p>
      )}
    </div>
  );
}
