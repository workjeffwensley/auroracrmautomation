import { getDeals, getDealLeads } from "../../src/lib/deals-data";
import AddDealDialog from "./add-deal-dialog";
import PipelineBoard from "./pipeline-board";
import DealsTable from "./deals-table";
import { OPEN_STAGES } from "../../src/lib/deal-types";
import { isPreviewMode } from "../../src/lib/preview";

// This page reads cookies and queries Supabase per request.
export const instant = false;

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function DealsPage() {
  const [deals, leads] = await Promise.all([getDeals(), getDealLeads()]);

  const open = deals.filter((d) => OPEN_STAGES.includes(d.stage));
  const won = deals.filter((d) => d.stage === "won");
  const lost = deals.filter((d) => d.stage === "lost");
  const negotiating = deals.filter((d) => d.stage === "negotiation");

  const openValue = open.reduce((sum, d) => sum + d.amount, 0);
  const wonValue = won.reduce((sum, d) => sum + d.amount, 0);
  const lostValue = lost.reduce((sum, d) => sum + d.amount, 0);
  const winRate =
    won.length + lost.length > 0
      ? Math.round((won.length / (won.length + lost.length)) * 100)
      : 0;

  const stats = [
    { label: "Open pipeline", value: formatMoney(openValue), sub: `${open.length} active deals` },
    { label: "In negotiation", value: formatMoney(negotiating.reduce((s, d) => s + d.amount, 0)), sub: `${negotiating.length} deal${negotiating.length === 1 ? "" : "s"}` },
    { label: "Won", value: formatMoney(wonValue), sub: `${won.length} won · ${winRate}% win rate` },
    { label: "Lost", value: formatMoney(lostValue), sub: `${lost.length} lost deals` },
  ];

  return (
    <div className="min-h-screen flex-1 px-6 py-10 sm:px-10">
      <div className="aurora-bg">
        <span className="aurora-blue-blob" />
      </div>

      <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-violet-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
            Deals
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Track your pipeline, negotiations, and closed deals.
          </p>
        </div>
        {!isPreviewMode() && <AddDealDialog leads={leads} />}
      </header>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-5">
            <p className="text-xs uppercase tracking-wide text-white/40">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-white/40">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="mb-8">
        <PipelineBoard deals={deals} />
      </div>

      <DealsTable deals={deals} />
    </div>
  );
}
