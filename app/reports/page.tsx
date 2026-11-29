import { getReportsData, type ReportPeriod } from "../../src/lib/reports-data";
import { generateInsights } from "../../src/lib/reports-insights";
import {
  RevenueChart,
  MonthlyDealsChart,
  ConversionBySourceChart,
} from "./charts";
import { Sparkles, TrendingUp, TrendingDown, Minus } from "lucide-react";

// This page reads cookies and queries Supabase per request.
export const instant = false;

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

const toneStyles = {
  positive: "border-emerald-400/30 bg-emerald-500/10",
  warning: "border-red-400/30 bg-red-500/10",
  neutral: "border-sky-400/30 bg-sky-500/10",
} as const;

const toneIcons = {
  positive: TrendingUp,
  warning: TrendingDown,
  neutral: Minus,
} as const;

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const { period: periodParam } = await searchParams;
  const period: ReportPeriod =
    periodParam === "month" || periodParam === "year" ? periodParam : "all";
  const data = await getReportsData(period);
  const insights = generateInsights(data);

  const stats = [
    { label: "Total revenue", value: formatMoney(data.totalRevenue), sub: `${data.wonDeals} won deals` },
    { label: "Win rate", value: `${data.winRate}%`, sub: `${data.wonDeals} won · ${data.lostDeals} lost` },
    { label: "Avg deal size", value: formatMoney(data.avgDealSize), sub: "Across won deals" },
    { label: "Lead conversion", value: `${data.overallConversion}%`, sub: `${data.convertedLeads} of ${data.totalLeads} leads` },
  ];

  return (
    <div className="min-h-screen flex-1 px-6 py-10 sm:px-10">
      <div className="aurora-bg">
        <span className="aurora-blue-blob" />
      </div>

      <header className="mb-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-violet-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
              Reports
            </h1>
            <p className="mt-1 text-sm text-white/50">
              Sales performance, revenue trends, conversions, and AI insights.
            </p>
          </div>
          {/* Period selector — always runs to the present, rolls over at
              the start of each new day automatically. */}
          <div className="flex rounded-lg border border-white/10 bg-white/5 p-1 text-xs">
            {([
              ["month", "This month"],
              ["year", "This year"],
              ["all", "All time"],
            ] as const).map(([key, labelText]) => (
              <a
                key={key}
                href={key === "all" ? "/reports" : `/reports?period=${key}`}
                className={`rounded-md px-3 py-1.5 transition-colors ${
                  period === key
                    ? "bg-teal-500/20 text-teal-300"
                    : "text-white/50 hover:bg-white/5 hover:text-white"
                }`}
              >
                {labelText}
              </a>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-white/40">
          Showing: <span className="text-teal-300">{data.periodLabel}</span> —
          up to date as of <span className="text-white/60">{data.asOf}</span>.
        </p>
      </header>

      {/* KPI summary */}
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

      {/* AI insights */}
      <div className="card mb-8 p-6">
        <div className="mb-4 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-teal-400">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">
              AI-generated insights
            </h2>
            <p className="text-[11px] text-white/40">
              Automatically analyzed from your sales and lead data
            </p>
          </div>
        </div>
        {insights.length === 0 ? (
          <p className="py-4 text-center text-sm text-white/40">
            Not enough data yet — add leads and deals to unlock insights.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {insights.map((insight) => {
              const Icon = toneIcons[insight.tone];
              return (
                <div
                  key={insight.title}
                  className={`rounded-xl border p-4 ${toneStyles[insight.tone]}`}
                >
                  <div className="flex items-start gap-2">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-white/80" />
                    <div>
                      <p className="text-sm font-medium text-white">
                        {insight.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-white/60">
                        {insight.detail}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Revenue chart */}
      <div className="card mb-8 p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Revenue — last 12 months
        </h2>
        <RevenueChart data={data.monthly} />
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Monthly performance */}
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            Monthly performance — leads vs deals won
          </h2>
          <MonthlyDealsChart data={data.monthly} />
        </div>

        {/* Lead conversion by source */}
        <div className="card p-6">
          <h2 className="mb-1 text-lg font-semibold text-white">
            Lead conversion by source
          </h2>
          <p className="mb-4 text-xs text-white/40">
            Percentage of leads that became customers, per source
          </p>
          {data.bySource.length === 0 ? (
            <p className="py-10 text-center text-sm text-white/40">
              No lead sources recorded yet.
            </p>
          ) : (
            <ConversionBySourceChart data={data.bySource} />
          )}
        </div>
      </div>

      {/* Monthly breakdown table */}
      <div className="card overflow-x-auto p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Monthly breakdown
        </h2>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/40">
              <th className="py-3 pr-4 font-medium">Month</th>
              <th className="py-3 pr-4 font-medium">Revenue</th>
              <th className="py-3 pr-4 font-medium">Deals won</th>
              <th className="py-3 pr-4 font-medium">Leads created</th>
              <th className="py-3 pr-4 font-medium">Converted</th>
              <th className="py-3 pr-4 font-medium">Conversion</th>
            </tr>
          </thead>
          <tbody>
            {[...data.monthly].reverse().map((m) => (
              <tr
                key={m.month}
                className="border-b border-white/5 transition-colors hover:bg-white/5"
              >
                <td className="py-3 pr-4 font-medium">
                  {new Date(`${m.month}-01T00:00:00`).toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                  {m.current && (
                    <span className="ml-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-2 py-0.5 text-[10px] font-normal text-teal-300">
                      in progress
                    </span>
                  )}
                </td>
                <td className="py-3 pr-4 font-semibold text-teal-300">
                  {formatMoney(m.revenue)}
                </td>
                <td className="py-3 pr-4 text-white/60">{m.deals}</td>
                <td className="py-3 pr-4 text-white/60">{m.leadsCreated}</td>
                <td className="py-3 pr-4 text-white/60">{m.leadsConverted}</td>
                <td className="py-3 pr-4 text-white/60">
                  {m.conversionRate}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
