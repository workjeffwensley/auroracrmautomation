"use client";

import { useMemo, useState } from "react";
import type { Deal, DealStage } from "../../src/lib/deal-types";
import { DEAL_STAGES, STAGE_LABELS } from "../../src/lib/deal-types";
import { updateDealStage } from "../../src/lib/deals-actions";
import { Search } from "lucide-react";

const stageStyles: Record<DealStage, string> = {
  prospecting: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  qualification: "bg-violet-500/15 text-violet-300 border-violet-400/30",
  proposal: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  negotiation: "bg-orange-500/15 text-orange-300 border-orange-400/30",
  won: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  lost: "bg-red-500/15 text-red-300 border-red-400/30",
};

const inputClass =
  "rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DealsTable({ deals }: { deals: Deal[] }) {
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<"all" | DealStage>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return deals.filter((deal) => {
      const matchesStage =
        stageFilter === "all" || deal.stage === stageFilter;
      const matchesQuery =
        !q ||
        [
          deal.title,
          deal.lead?.contact?.full_name,
          deal.lead?.contact?.company_name,
          deal.owner?.full_name,
        ]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q));
      return matchesStage && matchesQuery;
    });
  }, [deals, query, stageFilter]);

  return (
    <div className="card p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-white">All deals</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, contact, owner…"
              className={`${inputClass} w-full pl-9`}
            />
          </div>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as "all" | DealStage)}
            className={inputClass}
          >
            <option value="all" className="bg-[#0a0c1c]">All stages</option>
            {DEAL_STAGES.map((s) => (
              <option key={s} value={s} className="bg-[#0a0c1c]">
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/40">
              <th className="py-3 pr-4 font-medium">Deal</th>
              <th className="py-3 pr-4 font-medium">Contact</th>
              <th className="py-3 pr-4 font-medium">Amount</th>
              <th className="py-3 pr-4 font-medium">Stage</th>
              <th className="py-3 pr-4 font-medium">Owner</th>
              <th className="py-3 pr-4 font-medium">Created</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-white/40">
                  No deals found.
                </td>
              </tr>
            ) : (
              filtered.map((deal) => (
                <tr
                  key={deal.id}
                  className="border-b border-white/5 transition-colors hover:bg-white/5"
                >
                  <td className="py-3 pr-4 font-medium">{deal.title}</td>
                  <td className="py-3 pr-4 text-white/60">
                    {deal.lead?.contact?.full_name ?? "—"}
                    {deal.lead?.contact?.company_name
                      ? ` · ${deal.lead.contact.company_name}`
                      : ""}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-teal-300">
                    {formatMoney(deal.amount)}
                  </td>
                  <td className="py-3 pr-4">
                    <form action={updateDealStage} className="relative inline-block">
                      <input type="hidden" name="dealId" value={deal.id} />
                      <select
                        name="stage"
                        defaultValue={deal.stage}
                        onChange={(e) => e.currentTarget.form?.requestSubmit()}
                        className={`cursor-pointer appearance-none rounded-full border px-3 py-1 text-xs ${stageStyles[deal.stage]} focus:outline-none`}
                      >
                        {DEAL_STAGES.map((s) => (
                          <option key={s} value={s} className="bg-[#0a0c1c] text-white">
                            {STAGE_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </form>
                  </td>
                  <td className="py-3 pr-4 text-white/60">
                    {deal.owner?.full_name ?? "—"}
                  </td>
                  <td className="py-3 pr-4 text-white/60">
                    {formatDate(deal.created_at)}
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
