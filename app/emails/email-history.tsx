"use client";

import { useMemo, useState } from "react";
import type { EmailLog, FollowUp } from "../../src/lib/email-types";
import { statusStyles } from "../../src/lib/email-types";
import {
  cancelFollowUp,
  sendFollowUpNow,
  retryEmail,
} from "../../src/lib/emails-actions";
import { Search, Send, X } from "lucide-react";

const inputClass =
  "rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function FollowUpBadge({ status }: { status: FollowUp["status"] }) {
  const styles: Record<FollowUp["status"], string> = {
    pending: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    sent: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    cancelled: "bg-white/10 text-white/40 border-white/20",
  };
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-[11px] ${styles[status]}`}
    >
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export default function EmailHistory({
  logs,
  followUps,
}: {
  logs: EmailLog[];
  followUps: FollowUp[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesStatus =
        statusFilter === "all" || log.status === statusFilter;
      const matchesQuery =
        !q ||
        [
          log.subject,
          log.to_email,
          log.contact?.full_name,
          log.contact?.company_name,
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [logs, query, statusFilter]);

  const pendingFollowUps = followUps.filter((f) => f.status === "pending");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Delivery logs */}
      <div className="card p-6 lg:col-span-2">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-white">
            Email delivery logs
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search subject, recipient…"
                className={`${inputClass} w-full pl-9 sm:w-56`}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={inputClass}
            >
              <option value="all" className="bg-[#0a0c1c]">All statuses</option>
              {["sent", "queued", "opened", "failed"].map((s) => (
                <option key={s} value={s} className="bg-[#0a0c1c]">
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/40">
                <th className="py-3 pr-4 font-medium">Subject</th>
                <th className="py-3 pr-4 font-medium">Recipient</th>
                <th className="py-3 pr-4 font-medium">Contact</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 pr-4 font-medium">Sent</th>
                <th className="py-3 pr-4 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-white/40">
                    No emails found.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-white/5 transition-colors hover:bg-white/5"
                  >
                    <td className="py-3 pr-4 font-medium">{log.subject}</td>
                    <td className="py-3 pr-4 text-white/60">{log.to_email}</td>
                    <td className="py-3 pr-4 text-white/60">
                      {log.contact?.full_name ?? "—"}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] ${statusStyles[log.status]}`}
                      >
                        {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                      </span>
                    </td>
                                       <td className="py-3 pr-4 text-white/60">
                      {formatDate(log.created_at)}
                    </td>
                    <td className="py-3 pr-4">
                      {(log.status === "queued" || log.status === "failed") && (
                        <form action={retryEmail}>
                          <input type="hidden" name="emailLogId" value={log.id} />
                          <button
                            type="submit"
                            title="Re-send this email now"
                            className="flex items-center gap-1 rounded-lg border border-teal-400/30 bg-teal-500/10 px-2.5 py-1 text-[11px] text-teal-300 hover:bg-teal-500/20"
                          >
                            <Send className="h-3 w-3" />
                            Retry
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer email history + follow-ups */}
      <div className="space-y-6">
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            Customer email history
          </h2>
          {logs.length === 0 ? (
            <p className="py-4 text-center text-sm text-white/40">
              No emails sent yet.
            </p>
          ) : (
            <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {logs.slice(0, 20).map((log) => (
                <li
                  key={log.id}
                  className="rounded-lg border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-white">
                      {log.contact?.full_name ?? log.to_email}
                    </p>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] ${statusStyles[log.status]}`}
                    >
                      {log.status}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-teal-300">
                    {log.subject}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/30">
                    {formatDate(log.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-1 text-lg font-semibold text-white">
            Automated follow-ups
          </h2>
          <p className="mb-4 text-xs text-white/40">
            {pendingFollowUps.length} pending
          </p>
          {followUps.length === 0 ? (
            <p className="py-4 text-center text-sm text-white/40">
              No follow-ups scheduled.
            </p>
          ) : (
            <ul className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {followUps.map((f) => (
                <li
                  key={f.id}
                  className="rounded-lg border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-white">
                      {f.subject}
                    </p>
                    <FollowUpBadge status={f.status} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-white/50">
                    {f.contact?.full_name ?? "Unknown contact"} · due{" "}
                    {formatDate(f.due_at)}
                  </p>
                  {f.status === "pending" && (
                    <div className="mt-2 flex gap-2">
                      <form action={sendFollowUpNow}>
                        <input type="hidden" name="followUpId" value={f.id} />
                        <button
                          type="submit"
                          className="flex items-center gap-1 rounded-lg border border-teal-400/30 bg-teal-500/10 px-2.5 py-1 text-[11px] text-teal-300 hover:bg-teal-500/20"
                        >
                          <Send className="h-3 w-3" /> Send now
                        </button>
                      </form>
                      <form action={cancelFollowUp}>
                        <input type="hidden" name="followUpId" value={f.id} />
                        <button
                          type="submit"
                          className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-white/50 hover:bg-white/5"
                        >
                          <X className="h-3 w-3" /> Cancel
                        </button>
                      </form>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
