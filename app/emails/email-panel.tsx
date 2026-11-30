"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  createTemplate,
  deleteTemplate,
  sendEmail,
  createFollowUp,
  type ActionState,
} from "../../src/lib/emails-actions";
import type {
  ContactOption,
  EmailTemplate,
} from "../../src/lib/email-types";
import { Plus, Trash2, Send, BellRing } from "lucide-react";
import { isPreviewMode, PREVIEW_BLOCKED_MESSAGE } from "../../src/lib/preview";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function SubmitButton({
  label,
  pendingLabel,
}: {
  label: string;
  pendingLabel: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

function Dialog({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0a0c1c] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-lg font-medium">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function ErrorBox({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="mb-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      {error}
    </p>
  );
}

export default function EmailPanel({
  templates,
  contacts,
}: {
  templates: EmailTemplate[];
  contacts: ContactOption[];
}) {
  const [openDialog, setOpenDialog] = useState<
    null | "compose" | "template" | "followup"
  >(null);
  const [composeBody, setComposeBody] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [contactId, setContactId] = useState("");

  const contactOptions = contacts.map((c) => ({
    value: c.id,
    label: `${c.full_name}${c.email ? ` (${c.email})` : " (no email)"}`,
  }));

  // Template dialog
  const [templateState, templateAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await createTemplate(prev, formData);
      if (result.success) setOpenDialog(null);
      return result;
    },
    {}
  );

  // Compose dialog
  const [sendState, sendAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await sendEmail(prev, formData);
      if (result.success) setOpenDialog(null);
      return result;
    },
    {}
  );

  // Follow-up dialog
  const [followUpState, followUpAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await createFollowUp(prev, formData);
      if (result.success) setOpenDialog(null);
      return result;
    },
    {}
  );

  const contactSelect = (name: string) => (
    <select
      name={name}
      value={contactId}
      onChange={(e) => setContactId(e.target.value)}
      required
      className={inputClass}
    >
      <option value="" className="bg-[#0a0c1c]">
        Select recipient…
      </option>
      {contactOptions.map((o) => (
        <option key={o.value} value={o.value} className="bg-[#0a0c1c]">
          {o.label}
        </option>
      ))}
    </select>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Email templates */}
      <div className="card p-6 lg:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Email templates</h2>
          <button
            onClick={() => setOpenDialog("template")}
            disabled={isPreviewMode()}
            title={isPreviewMode() ? PREVIEW_BLOCKED_MESSAGE : undefined}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> New template
          </button>
        </div>
        {templates.length === 0 ? (
          <p className="py-8 text-center text-sm text-white/40">
            No templates yet. Create one to speed up composing.
          </p>
        ) : (
          <ul className="space-y-3">
            {templates.map((t) => (
              <li
                key={t.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {t.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-teal-300">
                      {t.subject}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-white/40">
                      {t.body}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => {
                        setComposeSubject(t.subject);
                        setComposeBody(t.body);
                        setOpenDialog("compose");
                      }}
                      className="rounded-lg border border-teal-400/30 bg-teal-500/10 px-3 py-1.5 text-xs text-teal-300 hover:bg-teal-500/20"
                    >
                      Use
                    </button>
                    <form action={deleteTemplate}>
                      <input type="hidden" name="templateId" value={t.id} />
                      <button
                        type="submit"
                        aria-label={`Delete ${t.name}`}
                        className="rounded-lg border border-red-400/30 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Quick actions */}
      <div className="card flex flex-col gap-3 p-6">
        <h2 className="text-lg font-semibold text-white">Quick actions</h2>
        <button
          onClick={() => {
            setComposeSubject("");
            setComposeBody("");
            setOpenDialog("compose");
          }}
          disabled={isPreviewMode()}
          title={isPreviewMode() ? PREVIEW_BLOCKED_MESSAGE : undefined}
          className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-4 w-4" /> Compose email
        </button>
        <button
          onClick={() => setOpenDialog("followup")}
          disabled={isPreviewMode()}
          title={isPreviewMode() ? PREVIEW_BLOCKED_MESSAGE : undefined}
          className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-3 text-sm text-white/80 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <BellRing className="h-4 w-4" /> Schedule follow-up
        </button>
        <p className="mt-auto text-xs text-white/30">
          Composed emails are logged in Email delivery logs below.
        </p>
      </div>

      {/* Compose dialog */}
      <Dialog
        title="Compose email"
        open={openDialog === "compose"}
        onClose={() => setOpenDialog(null)}
      >
        <ErrorBox error={sendState.error} />
        <form action={sendAction} className="space-y-3">
          {contactSelect("contact_id")}
          <input
            name="subject"
            required
            placeholder="Subject *"
            value={composeSubject}
            onChange={(e) => setComposeSubject(e.target.value)}
            className={inputClass}
          />
          <textarea
            name="body"
            rows={8}
            required
            placeholder="Write your message…"
            value={composeBody}
            onChange={(e) => setComposeBody(e.target.value)}
            className={inputClass}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpenDialog(null)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
            >
              Cancel
            </button>
            <SubmitButton label="Send email" pendingLabel="Sending…" />
          </div>
        </form>
      </Dialog>

      {/* New template dialog */}
      <Dialog
        title="New email template"
        open={openDialog === "template"}
        onClose={() => setOpenDialog(null)}
      >
        <ErrorBox error={templateState.error} />
        <form action={templateAction} className="space-y-3">
          <input name="name" required placeholder="Template name *" className={inputClass} />
          <input name="subject" required placeholder="Subject *" className={inputClass} />
          <textarea
            name="body"
            rows={6}
            required
            placeholder="Template body — use {{first_name}}, {{company}} as merge tags."
            className={inputClass}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpenDialog(null)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
            >
              Cancel
            </button>
            <SubmitButton label="Save template" pendingLabel="Saving…" />
          </div>
        </form>
      </Dialog>

      {/* Schedule follow-up dialog */}
      <Dialog
        title="Schedule automated follow-up"
        open={openDialog === "followup"}
        onClose={() => setOpenDialog(null)}
      >
        <ErrorBox error={followUpState.error} />
        <form action={followUpAction} className="space-y-3">
          {contactSelect("contact_id")}
          <input name="subject" required placeholder="Follow-up subject *" className={inputClass} />
          <input name="due_at" type="datetime-local" required className={inputClass} />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpenDialog(null)}
              className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
            >
              Cancel
            </button>
            <SubmitButton label="Schedule" pendingLabel="Scheduling…" />
          </div>
        </form>
      </Dialog>
    </div>
  );
}
