"use client";

import { useMemo, useState } from "react";
import type { Lead, LeadStatus, SalesRep } from "../../src/lib/lead-types";
import { LEAD_STATUSES } from "../../src/lib/lead-types";
import {
  assignLead,
  deleteLead,
  updateLeadStatus,
} from "../../src/lib/leads-actions";
import { Search, Trash2 } from "lucide-react";
import ScoreLeadButton from "./score-lead-button";

const statusStyles: Record<LeadStatus, string> = {
  new: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  contacted: "bg-violet-500/15 text-violet-300 border-violet-400/30",
  qualified: "bg-teal-500/15 text-teal-300 border-teal-400/30",
  proposal_sent: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  negotiation: "bg-orange-500/15 text-orange-300 border-orange-400/30",
  converted: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  lost: "bg-red-500/15 text-red-300 border-red-400/30",
};

const statusLabels: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal_sent: "Proposal Sent",
  negotiation: "Negotiation",
  converted: "Converted",
  lost: "Lost",
};

const inputClass =
  "rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function scoreColor(score: number) {
  if (score >= 70) return "text-emerald-300";
  if (score >= 40) return "text-amber-300";
  return "text-red-300";
}

export default function LeadsTable({
  leads,
  reps,
}: {
  leads: Lead[];
  reps: SalesRep[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | LeadStatus>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesStatus =
        statusFilter === "all" || lead.status === statusFilter;
      const matchesQuery =
        !q ||
        [
          lead.contact?.full_name,
          lead.contact?.company_name,
          lead.contact?.email,
          lead.assignee?.full_name,
          lead.source,
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [leads, query, statusFilter]);

  return (
    <div className="card p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, company, email…"
            className={`${inputClass} w-full pl-9`}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | LeadStatus)
          }
          className={inputClass}
        >
          <option value="all" className="bg-[#0a0c1c]">All statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s} className="bg-[#0a0c1c]">
              {statusLabels[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/40">
              <th className="py-3 pr-4 font-medium">Name</th>
              <th className="py-3 pr-4 font-medium">Company</th>
              <th className="py-3 pr-4 font-medium">Contact</th>
              <th className="py-3 pr-4 font-medium">Source</th>
              <th className="py-3 pr-4 font-medium">Status</th>
              <th className="py-3 pr-4 font-medium">AI Score</th>
              <th className="py-3 pr-4 font-medium">Sales Rep</th>
              <th className="py-3 pr-4 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-white/40">
                  No leads found.
                </td>
              </tr>
            ) : (
              filtered.map((lead) => (
                <tr
                  key={lead.id}
                  className="border-b border-white/5 transition-colors hover:bg-white/5"
                >
                  <td className="py-3 pr-4 font-medium">
                    {lead.contact?.full_name ?? "—"}
                  </td>
                  <td className="py-3 pr-4 text-white/60">
                    {lead.contact?.company_name ?? "—"}
                  </td>
                  <td className="py-3 pr-4 text-white/60">
                    {lead.contact?.email ?? "—"}
                    {lead.contact?.phone ? ` · ${lead.contact.phone}` : ""}
                  </td>
                  <td className="py-3 pr-4 text-white/60">
                    {lead.source ?? "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <form action={updateLeadStatus} className="relative inline-block">
                      <input type="hidden" name="leadId" value={lead.id} />
                      <select
                        name="status"
                        defaultValue={lead.status}
                        onChange={(e) => e.currentTarget.form?.requestSubmit()}
                        className={`cursor-pointer appearance-none rounded-full border px-3 py-1 pl-3 text-xs ${statusStyles[lead.status]} focus:outline-none`}
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-[#0a0c1c] text-white">
                            {statusLabels[s]}
                          </option>
                        ))}
                      </select>
                    </form>
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex flex-col gap-1">
                      <span className={`font-semibold ${scoreColor(lead.score)}`}>
                        {lead.score}
                      </span>
                      <ScoreLeadButton leadId={lead.id} />
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <form action={assignLead}>
                      <input type="hidden" name="leadId" value={lead.id} />
                      <select
                        name="repId"
                        defaultValue={lead.assigned_to ?? ""}
                        onChange={(e) => e.currentTarget.form?.requestSubmit()}
                        className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-white/80 focus:outline-none"
                      >
                        <option value="" className="bg-[#0a0c1c]">Unassigned</option>
                        {reps.map((rep) => (
                          <option key={rep.id} value={rep.id} className="bg-[#0a0c1c]">
                            {rep.full_name}
                          </option>
                        ))}
                      </select>
                    </form>
                  </td>
                  <td className="py-3 pr-4">
                    <form
                      action={deleteLead}
                      onSubmit={(e) => {
                        if (!confirm("Delete this lead? This cannot be undone."))
                          e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="leadId" value={lead.id} />
                      <button
                        type="submit"
                        aria-label={`Delete lead ${lead.contact?.full_name ?? ""}`}
                        title="Delete lead"
                        className="rounded-lg border border-red-400/30 bg-red-500/10 p-1.5 text-red-300 transition-colors hover:bg-red-500/20"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
