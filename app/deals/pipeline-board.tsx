"use client";

import { useMemo, useState } from "react";
import type { Deal, DealStage } from "../../src/lib/deal-types";
import { DEAL_STAGES, OPEN_STAGES, STAGE_LABELS } from "../../src/lib/deal-types";
import { updateDealStage } from "../../src/lib/deals-actions";

const stageAccent: Record<DealStage, string> = {
  prospecting: "bg-sky-400",
  qualification: "bg-violet-400",
  proposal: "bg-amber-400",
  negotiation: "bg-orange-400",
  won: "bg-emerald-400",
  lost: "bg-red-400",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function PipelineBoard({ deals }: { deals: Deal[] }) {
  const [filter, setFilter] = useState<"all" | "open">("all");

  const visible = useMemo(
    () =>
      deals.filter((d) =>
        filter === "all" ? true : OPEN_STAGES.includes(d.stage)
      ),
    [deals, filter]
  );

  const columns = useMemo(() => {
    const map = new Map<DealStage, Deal[]>();
    for (const stage of DEAL_STAGES) map.set(stage, []);
    for (const deal of visible) {
      map.get(deal.stage)?.push(deal);
    }
    return map;
  }, [visible]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Sales pipeline</h2>
        <div className="flex rounded-lg border border-white/10 bg-white/5 p-1 text-xs">
          {(["all", "open"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1.5 transition-colors ${filter === f
                  ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white"
                  : "text-white/50 hover:text-white"
                }`}
            >
              {f === "all" ? "All deals" : "Open deals"}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[1100px] grid-cols-6 gap-3">
          {DEAL_STAGES.map((stage) => {
            const stageDeals = columns.get(stage) ?? [];
            const total = stageDeals.reduce((sum, d) => sum + d.amount, 0);
            return (
              <div
                key={stage}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
              >
                <div className="mb-3 flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${stageAccent[stage]}`}
                  />
                  <span className="text-xs font-medium text-white/80">
                    {STAGE_LABELS[stage]}
                  </span>
                </div>
                <p className="mb-1 text-sm font-semibold text-white">
                  {formatMoney(total)}
                </p>
                <p className="mb-3 text-[11px] text-white/40">
                  {stageDeals.length} deal{stageDeals.length === 1 ? "" : "s"}
                </p>

                <div className="space-y-2">
                  {stageDeals.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-white/10 px-2 py-4 text-center text-[11px] text-white/30">
                      Empty
                    </p>
                  ) : (
                    stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className="rounded-lg border border-white/10 bg-[#0d1026] p-2.5"
                      >
                        <p className="truncate text-xs font-medium text-white">
                          {deal.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-white/40">
                          {deal.lead?.contact?.company_name ??
                            deal.lead?.contact?.full_name ??
                            "No contact"}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs font-semibold text-teal-300">
                            {formatMoney(deal.amount)}
                          </span>
                          {deal.stage === "negotiation" && (
                            <span className="rounded-full border border-orange-400/30 bg-orange-500/15 px-2 py-0.5 text-[10px] text-orange-300">
                              Negotiating
                            </span>
                          )}
                        </div>
                        <form action={updateDealStage} className="mt-2">
                          <input type="hidden" name="dealId" value={deal.id} />
                          <select
                            name="stage"
                            defaultValue={deal.stage}
                            onChange={(e) =>
                              e.currentTarget.form?.requestSubmit()
                            }
                            className="w-full cursor-pointer rounded-md border border-white/10 bg-white/5 px-1.5 py-1 text-[10px] text-white/60 focus:outline-none"
                          >
                            {DEAL_STAGES.map((s) => (
                              <option key={s} value={s} className="bg-[#0a0c1c]">
                                {STAGE_LABELS[s]}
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
      </div>
    </div>
  );
}
