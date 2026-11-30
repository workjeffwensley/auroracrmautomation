"use client";

import { useState } from "react";
import type { SupportTicket } from "../../src/lib/support-types";
import { TICKET_PRIORITIES, priorityStyles, statusStyles } from "../../src/lib/support-types";
import { createTicket, updateTicket, type ActionState } from "../../src/lib/support-actions";
import { isPreviewMode, PREVIEW_BLOCKED_MESSAGE } from "../../src/lib/preview";
import { useActionState } from "react";
import { Plus, X } from "lucide-react";
import { useFormStatus } from "react-dom";

const inputClass =
  "w-full rounded-lg border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";
const selectClass =
  "cursor-pointer rounded-lg border-white/10 bg-white/5 px-2 py-1 text-xs text-white/80 focus:outline-none";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "Creating…" : "Create ticket"}
    </button>
  );
}

export default function TicketsBoard({
  tickets,
  contacts,
}: {
  tickets: SupportTicket[];
  contacts: { id: string; full_name: string }[];
}) {
  const [showNew, setShowNew] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  const filtered = tickets.filter((t) =>
    filter === "all" ? true : t.status === filter
  );

  const [state, formAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await createTicket(prev, formData);
      if (result.success) setShowNew(false);
      return result;
    },
    {}
  );

  const columns: { key: string; label: string; match: string[] }[] = [
    { key: "open", label: "Open", match: ["open"] },
    { key: "escalated", label: "Escalated", match: ["escalated"] },
    { key: "resolved", label: "Resolved", match: ["resolved"] },
  ];

  return (
    <div className="card p-6">
      <div className="mb-4 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-white">Support tickets</h2>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border-white/10 bg-white/5 p-1 text-xs">
            {(["all", "open", "escalated", "resolved"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-md px-3 py-1.5 capitalize transition-colors ${filter === f
                    ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white"
                    : "text-white/50 hover:text-white"
                  }`}
              >
                {f}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={isPreviewMode()}
            title={isPreviewMode() ? PREVIEW_BLOCKED_MESSAGE : undefined}
          >
            <Plus className="h-4 w-4" /> New ticket
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-white/40">
          No tickets {filter === "all" ? "yet" : `in "${filter}"`}.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {columns.map((col) => {
            const colTickets = filtered.filter((t) =>
              col.match.includes(t.status)
            );
            return (
              <div key={col.key} className="rounded-xl border-white/10 bg-white/[0.03] p-3">
                <div className="mb-3 flex items-center gap-2">
                  <span className="text-xs font-medium text-white/80">
                    {col.label}
                  </span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/50">
                    {colTickets.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {colTickets.length === 0 ? (
                    <p className="rounded-lg border-dashed border-white/10 px-2 py-4 text-center text-[11px] text-white/30">
                      Empty
                    </p>
                  ) : (
                    colTickets.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-lg border-white/10 bg-[#0d1026] p-3"
                      >
                        <p className="truncate text-xs font-medium text-white">
                          {t.subject}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-white/40">
                          {t.contact?.full_name ?? "No contact"}
                          {t.contact?.company_name ? ` · ${t.contact.company_name}` : ""}
                        </p>
                        {t.description && (
                          <p className="mt-1 line-clamp-2 text-[11px] text-white/30">
                            {t.description}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${priorityStyles[t.priority]}`}
                          >
                            {t.priority}
                          </span>
                          <form action={updateTicket}>
                            <input type="hidden" name="ticketId" value={t.id} />
                            <select
                              name="priority"
                              defaultValue={t.priority}
                              onChange={(e) => e.currentTarget.form?.requestSubmit()}
                              className={selectClass}
                              aria-label="Set priority"
                            >
                              {TICKET_PRIORITIES.map((p) => (
                                <option key={p} value={p} className="bg-[#0a0c1c]">
                                  {p}
                                </option>
                              ))}
                            </select>
                          </form>
                        </div>
                        <form action={updateTicket} className="mt-2">
                          <input type="hidden" name="ticketId" value={t.id} />
                          <select
                            name="status"
                            defaultValue={t.status}
                            onChange={(e) => e.currentTarget.form?.requestSubmit()}
                            className={`w-full cursor-pointer rounded-full border px-2 py-1 text-[10px] capitalize ${statusStyles[t.status]}`}
                            aria-label="Set status"
                          >
                            {["open", "escalated", "resolved"].map((s) => (
                              <option key={s} value={s} className="bg-[#0a0c1c] text-white">
                                {s}
                              </option>
                            ))}
                          </select>
                        </form>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New ticket dialog */}
      {showNew && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowNew(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border-white/10 bg-[#0a0c1c] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-medium">New support ticket</h3>
              <button
                onClick={() => setShowNew(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {state.error && (
              <p className="mb-3 rounded-lg border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {state.error}
              </p>
            )}
            <form action={formAction} className="space-y-3">
              <input name="subject" required placeholder="Subject *" className={inputClass} />
              <textarea
                name="description"
                rows={4}
                placeholder="Describe the issue…"
                className={inputClass}
              />
              <div className="grid grid-cols-2 gap-3">
                <select name="priority" defaultValue="medium" className={inputClass}>
                  {TICKET_PRIORITIES.map((p) => (
                    <option key={p} value={p} className="bg-[#0a0c1c]">
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
                <select name="contact_id" defaultValue="" className={inputClass}>
                  <option value="" className="bg-[#0a0c1c]">No contact</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#0a0c1c]">
                      {c.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNew(false)}
                  className="rounded-lg border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
                >
                  Cancel
                </button>
                <SubmitButton />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
