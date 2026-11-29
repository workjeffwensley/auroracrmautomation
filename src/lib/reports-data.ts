import { createClient } from "./supabase/server";

export interface MonthlyPerformance {
  month: string;
  revenue: number;
  deals: number;
  leadsCreated: number;
  leadsConverted: number;
  conversionRate: number;
  /** True for the month in progress — its numbers keep growing until the
   *  month ends (and the next month becomes current) automatically. */
  current: boolean;
}

export interface ReportsData {
  periodLabel: string;
  periodStart: string;
  /** Human label of the latest data point, e.g. "November 29, 2026". */
  asOf: string;
  totalRevenue: number;
  totalDeals: number;
  wonDeals: number;
  lostDeals: number;
  winRate: number;
  avgDealSize: number;
  totalLeads: number;
  convertedLeads: number;
  overallConversion: number;
  monthly: MonthlyPerformance[];
  bySource: { source: string; leads: number; converted: number; rate: number }[];
}

export type ReportPeriod = "month" | "year" | "all";

/** YYYY-MM key in local time (this is what the charts bucket by). */
function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Report period helpers.
 *
 * The period always runs *to the present*: it is inclusive of today and
 * automatically rolls over at the start of a new day/month/year — e.g.
 * on Nov 25, 2026 "This month" covers Nov 1–25 (and grows to Nov 26 on
 * the 26th), "This year" covers Jan 1 – today.
 */
export function getPeriodRange(period: ReportPeriod): { start: string; label: string } {
  const now = new Date();
  if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const label = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    return { start: start.toISOString(), label: `${label} (to date)` };
  }
  if (period === "year") {
    const start = new Date(now.getFullYear(), 0, 1);
    const label = `Year ${now.getFullYear()} (to date)`;
    return { start: start.toISOString(), label };
  }
  // "all": everything recorded so far, still explicitly bounded at "now".
  const start = new Date(0);
  return { start: start.toISOString(), label: "All time" };
}

export async function getReportsData(period: ReportPeriod = "all"): Promise<ReportsData> {
  const supabase = await createClient();
  const { start: periodStart, label: periodLabel } = getPeriodRange(period);

  const [dealsRes, leadsRes] = await Promise.all([
    supabase
      .from("deals")
      .select("amount, stage, created_at")
      .gte("created_at", periodStart)
      .limit(2000),
    supabase
      .from("leads")
      .select("status, source, created_at")
      .gte("created_at", periodStart)
      .limit(2000),
  ]);

  const deals = dealsRes.data ?? [];
  const leads = leadsRes.data ?? [];

  const won = deals.filter((d) => d.stage === "won");
  const lost = deals.filter((d) => d.stage === "lost");
  const totalRevenue = won.reduce((s, d) => s + (Number(d.amount) || 0), 0);
  const closedCount = won.length + lost.length;

  // Build 12 monthly buckets ending at the CURRENT month — the last
  // bucket is the month in progress, so today's records are included as
  // soon as they are created, and next month the window rolls over on
  // its own.
  const buckets = new Map<
    string,
    { revenue: number; deals: number; leads: number; converted: number }
  >();
  const now = new Date();
  const currentMonth = monthKey(now);
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.set(monthKey(d), {
      revenue: 0,
      deals: 0,
      leads: 0,
      converted: 0,
    });
  }

  for (const deal of won) {
    if (!deal.created_at) continue;
    // Bucket by the LOCAL month so a deal created "today" never lands in
    // yesterday's/month's bucket because of a UTC offset.
    const b = buckets.get(monthKey(new Date(deal.created_at)));
    if (b) {
      b.revenue += Number(deal.amount) || 0;
      b.deals += 1;
    }
  }

  for (const lead of leads) {
    if (!lead.created_at) continue;
    const b = buckets.get(monthKey(new Date(lead.created_at)));
    if (!b) continue;
    b.leads += 1;
    if (lead.status === "converted") b.converted += 1;
  }

  const monthly: MonthlyPerformance[] = Array.from(buckets.entries()).map(
    ([month, b]) => ({
      month,
      revenue: b.revenue,
      deals: b.deals,
      leadsCreated: b.leads,
      leadsConverted: b.converted,
      conversionRate: b.leads > 0 ? Math.round((b.converted / b.leads) * 100) : 0,
      current: month === currentMonth,
    })
  );

  // Lead conversion by source (within the selected period)
  const sourceMap = new Map<string, { leads: number; converted: number }>();
  for (const lead of leads) {
    const key = lead.source || "unknown";
    const entry = sourceMap.get(key) ?? { leads: 0, converted: 0 };
    entry.leads += 1;
    if (lead.status === "converted") entry.converted += 1;
    sourceMap.set(key, entry);
  }
  const bySource = Array.from(sourceMap.entries())
    .map(([source, { leads: l, converted: c }]) => ({
      source,
      leads: l,
      converted: c,
      rate: l > 0 ? Math.round((c / l) * 100) : 0,
    }))
    .sort((a, b) => b.leads - a.leads);

  return {
    periodLabel,
    periodStart,
    asOf: now.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }),
    totalRevenue,
    totalDeals: deals.length,
    wonDeals: won.length,
    lostDeals: lost.length,
    winRate: closedCount > 0 ? Math.round((won.length / closedCount) * 100) : 0,
    avgDealSize: won.length > 0 ? Math.round(totalRevenue / won.length) : 0,
    totalLeads: leads.length,
    convertedLeads: leads.filter((l) => l.status === "converted").length,
    overallConversion:
      leads.length > 0
        ? Math.round(
          (leads.filter((l) => l.status === "converted").length /
            leads.length) *
          100
        )
        : 0,
    monthly,
    bySource,
  };
}
