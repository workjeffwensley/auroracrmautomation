import { createClient } from "./supabase/server";
import { isPreviewMode } from "./preview";
import { demoDashboardStats } from "./demo-data";
import { connection } from "next/server";
import type { DashboardStats } from "./analytics-types";

export type { DashboardStats };

function safeCount(result: { count: number | null } | null, fallback = 0) {
  return result?.count ?? fallback;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  // Demo data is time-based (rolling 12-month window), so opt out of
  // prerendering before reading the clock.
  if (isPreviewMode()) {
    await connection();
    return demoDashboardStats();
  }
  const supabase = await createClient();

  const [customers, leads, deals, wonDeals] = await Promise.all([
    supabase.from("contacts").select("*", { count: "exact", head: true }),
    supabase.from("leads").select("*", { count: "exact", head: true }),
    supabase
      .from("deals")
      .select("amount", { count: "exact" })
      .in("stage", [
        "prospecting",
        "qualification",
        "proposal",
        "negotiation",
      ]),
    supabase
      .from("deals")
      .select("amount, created_at")
      .eq("stage", "won")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const activeDealsData = deals.data ?? [];

  // Group won deals into monthly revenue buckets for the chart.
  const monthly = new Map<string, { revenue: number; deals: number }>();
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthly.set(d.toISOString().slice(0, 7), { revenue: 0, deals: 0 });
  }
  for (const deal of wonDeals.data ?? []) {
    if (!deal.created_at) continue;
    const key = deal.created_at.slice(0, 7);
    const bucket = monthly.get(key);
    if (bucket) {
      bucket.revenue += Number(deal.amount) || 0;
      bucket.deals += 1;
    }
  }

  const salesPerformance = Array.from(monthly.entries()).map(
    ([month, { revenue, deals: dealCount }]) => ({
      month,
      revenue,
      deals: dealCount,
    })
  );

  return {
    totalCustomers: safeCount(customers as unknown as { count: number | null } | null),
    totalLeads: safeCount(leads as unknown as { count: number | null } | null),
    activeDeals: safeCount(deals as unknown as { count: number | null } | null),
    totalRevenue:
      activeDealsData?.reduce((sum, d) => sum + (Number(d.amount) || 0), 0) ??
      0,
    salesPerformance,
    recentActivities: [],
  };
}
