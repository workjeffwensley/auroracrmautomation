import { getDashboardStats } from "@/src/lib/dashboard-data";
import SalesPerformanceChart from "./sales-performance-chart";
import {
  Handshake,
  TrendingUp,
  Users,
  UserPlus,
} from "lucide-react";

// This page reads cookies and queries Supabase, so it is a blocking
// (server-rendered per request) route rather than a static/instant one.
export const instant = false;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
    notation: value >= 100000 ? "compact" : "standard",
  }).format(value);
}

const stats = [
  { key: "totalCustomers", label: "Total Customers", icon: Users, color: "text-violet-400" },
  { key: "totalLeads", label: "Total Leads", icon: UserPlus, color: "text-teal-400" },
  { key: "activeDeals", label: "Active Deals", icon: Handshake, color: "text-sky-400" },
  { key: "totalRevenue", label: "Total Revenue", icon: TrendingUp, color: "text-emerald-400" },
] as const;

export default async function DashboardPage() {
  const data = await getDashboardStats();

  const statValues: Record<(typeof stats)[number]["key"], string> = {
    totalCustomers: data.totalCustomers.toLocaleString(),
    totalLeads: data.totalLeads.toLocaleString(),
    activeDeals: data.activeDeals.toLocaleString(),
    totalRevenue: formatCurrency(data.totalRevenue),
  };

  return (
    <div className="min-h-screen flex-1 px-6 py-10 sm:px-10">
      <div className="aurora-bg">
        <span className="aurora-blue-blob" />
      </div>

      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-violet-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Welcome back — here&apos;s what&apos;s happening across AuroraCRM.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ key, label, icon: Icon, color }) => (
          <div key={key} className="card p-5 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/60">{label}</span>
              <Icon className={`h-5 w-5 ${color}`} />
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {statValues[key]}
            </p>
          </div>
        ))}
      </section>

      <section className="mt-6">
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-medium">Sales Performance</h2>
          <SalesPerformanceChart data={data.salesPerformance} />
        </div>
      </section>
    </div>
  );
}
