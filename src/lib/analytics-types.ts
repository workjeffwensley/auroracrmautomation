// Client-safe report/dashboard types (no server-only imports).
//
// Kept in their own module so demo-data.ts can import the types without
// creating a runtime cycle with the data loaders that import demo-data.

export interface DashboardStats {
  totalCustomers: number;
  totalLeads: number;
  activeDeals: number;
  totalRevenue: number;
  salesPerformance: { month: string; revenue: number; deals: number }[];
  recentActivities: {
    id: string;
    type: string;
    description: string;
    created_at: string;
  }[];
}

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
