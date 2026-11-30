// Sample data used by preview mode so every screen is populated during a
// demo — nobody has to add a lead or click around to "make it look real".
//
// Everything is derived deterministically from fixed seed arrays plus the
// current date, so the numbers are stable within a session and the charts
// always run up to the present month.
import type { Lead, SalesRep } from "./lead-types";
import type { Deal } from "./deal-types";
import type { Contact, ContactDetail } from "./contact-types";
import type {
  EmailTemplate,
  EmailLog,
  FollowUp,
  ContactOption,
} from "./email-types";
import type { SupportTicket, Conversation } from "./support-types";
import type { DashboardStats } from "./analytics-types";
import type { ReportsData } from "./analytics-types";

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(10, 0, 0, 0);
  return d;
};

const monthsAgo = (n: number, day = 12) => {
  const d = new Date();
  // Set the month first, then clamp the day so a short month can't
  // overflow into the next one.
  d.setDate(1);
  d.setMonth(d.getMonth() - n);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  d.setHours(11, 0, 0, 0);
  return d;
};

const REP_NAMES = ["Maya Chen", "Daniel Reyes", "Priya Nair", "Tom Okafor"];

const COMPANIES = [
  "Northwind Labs",
  "Cobalt River Co.",
  "Helix Analytics",
  "Lumen Freight",
  "Blue Harbor Media",
  "Orbit Pay",
  "Terra Health",
  "Quartz Retail",
  "Aster Robotics",
  "Vantage Legal",
  "Neon Grid",
  "Pine & Peak",
];

const FIRST = [
  "Ava", "Noah", "Mia", "Liam", "Zoe", "Ethan", "Isla", "Marcus",
  "Hana", "Diego", "Clara", "Owen", "Nina", "Ravi", "Sofia", "Jonah",
];
const LAST = [
  "Bennett", "Alvarez", "Kim", "Osei", "Novak", "Fischer", "Ramos",
  "Whitfield", "Duarte", "Larsen", "Moreau", "Tanaka",
];

const SOURCES = ["website", "referral", "linkedin", "cold outreach", "event"];

export const SALES_REPS: SalesRep[] = REP_NAMES.map((full_name, i) => ({
  id: `rep-${i + 1}`,
  full_name,
}));

const CONTACTS: Contact[] = Array.from({ length: 24 }, (_, i) => {
  const first = FIRST[i % FIRST.length];
  const last = LAST[i % LAST.length];
  return {
    id: `demo-contact-${i + 1}`,
    full_name: `${first} ${last}`,
    email: `${first.toLowerCase()}.${last.toLowerCase()}${i >= FIRST.length ? i : ""}@example.com`,
    phone: `+1 (555) ${String(100 + i).padStart(3, "0")}-0${String(10 + i).slice(-2)}`,
    company_name: COMPANIES[i % COMPANIES.length],
    // Spread contacts across the same 12 months as the deals, so the
    // monthly report columns line up with the revenue chart.
    created_at: monthsAgo(11 - (i % 12), 4 + (i % 20)).toISOString(),
    lead_count: 0,
    deal_count: 0,
    total_deal_amount: 0,
    won_deal_amount: 0,
    lead_statuses: [],
    has_lost_deal: false,
    has_open_deal: false,
  };
});

const DEAL_TITLES = [
  "Annual platform license",
  "Analytics add-on",
  "Enterprise onboarding",
  "API usage expansion",
  "Team seats upgrade",
  "Data migration package",
  "Support retainer",
  "Custom integration",
  "Security review package",
  "Reporting workspace",
  "SSO & access control",
  "Sandbox environment",
  "Priority support tier",
  "Workflow automation pack",
  "Audit log retention",
  "Multi-region hosting",
];

// Each deal gets a distinct title so the "all deals" table never looks like
// duplicated rows during a demo.
function dealTitle(i: number): string {
  const base = DEAL_TITLES[i % DEAL_TITLES.length];
  const round = Math.floor(i / DEAL_TITLES.length);
  return round === 0 ? base : `${base} (renewal ${round})`;
}

// Stage assigned to the n-th demo deal. Shared by the deals list and the
// derived lead statuses so both stay consistent without one dataset having
// to read the other at module-evaluation time.
const STAGE_CYCLE = [
  "prospecting",
  "won",
  "qualification",
  "won",
  "proposal",
  "lost",
  "negotiation",
  "won",
  "lost",
  "won",
] as const;
const dealStageAt = (n: number) => STAGE_CYCLE[n % STAGE_CYCLE.length];

export const DEMO_DEALS: Deal[] = Array.from({ length: 24 }, (_, i) => {
  // Rows line up with DEMO_LEADS by index, so the lead can be resolved
  // without referencing the leads array (which is declared below).
  const lead = CONTACTS[i % CONTACTS.length];
  const leadId = `demo-lead-${(i % CONTACTS.length) + 1}`;
  // Cycle every stage evenly (including won/lost) so the charts have data.
  // Weighted toward closed deals so revenue appears in every month.
  const stage = dealStageAt(i);
  // Closed deals are spread across every one of the last 12 months so the
  // monthly revenue chart and the "up to present" reports never look empty.
  const created = stage === "won" || stage === "lost"
    ? monthsAgo(11 - (Math.floor(i / 2) % 12), 3 + (i % 22))
    : monthsAgo(i % 4, 5 + (i % 20));
  return {
    id: `demo-deal-${i + 1}`,
    lead_id: leadId,
    title: dealTitle(i),
    amount: 4000 + ((i * 3750) % 21000),
    stage,
    created_at: created.toISOString(),
    lead: {
      contact: {
        full_name: lead.full_name,
        company_name: lead.company_name,
      },
    },
    owner: { full_name: SALES_REPS[i % SALES_REPS.length].full_name },
  };
});

export const DEMO_LEADS: Lead[] = CONTACTS.map((c, i) => {
  const id = `demo-lead-${i + 1}`;
  // Pair source and status so every source shows a believable mix of
  // conversions: referral strongest, cold outreach weakest. This is the
  // single source of truth for lead status.
  const sourceByOutcome: Record<string, string[]> = {
    referral: ["converted", "qualified", "converted", "proposal_sent", "converted"],
    website: ["new", "converted", "contacted", "qualified", "contacted"],
    linkedin: ["contacted", "converted", "new", "proposal_sent", "qualified"],
    event: ["qualified", "converted", "contacted", "new", "qualified"],
    "cold outreach": ["lost", "new", "contacted", "lost", "new"],
  };
  const source = SOURCES[i % SOURCES.length];
  const bucket = sourceByOutcome[source] ?? [];
  const sourceIndex = CONTACTS.slice(0, i).filter(
    (_, n) => SOURCES[n % SOURCES.length] === source
  ).length;
  const status = ((bucket[sourceIndex % bucket.length] ?? "new") as Lead["status"]);
  return {
    id,
    contact_id: c.id,
    source,
    status,
    score: 45 + ((i * 13) % 55),
    assigned_to: SALES_REPS[i % SALES_REPS.length].id,
    created_at: c.created_at,
    contact: {
      full_name: c.full_name,
      email: c.email,
      phone: c.phone,
      company_name: c.company_name,
    },
    assignee: { full_name: SALES_REPS[i % SALES_REPS.length].full_name },
  };
});

export const DEMO_CONTACTS: (Contact & { segment: string })[] = CONTACTS.map(
  (c, i) => {
    const cLeads = DEMO_LEADS.filter((l) => l.contact_id === c.id);
    const cDeals = DEMO_DEALS.filter((d) => cLeads.some((l) => l.id === d.lead_id));
    const won = cDeals.filter((d) => d.stage === "won");
    const lost = cDeals.filter((d) => d.stage === "lost");
    const open = cDeals.filter((d) =>
      ["prospecting", "qualification", "proposal", "negotiation"].includes(d.stage)
    );
    const wonAmount = won.reduce((s, d) => s + d.amount, 0);
    return {
      ...c,
      lead_count: cLeads.length,
      deal_count: cDeals.length,
      total_deal_amount: cDeals.reduce((s, d) => s + d.amount, 0),
      won_deal_amount: wonAmount,
      lead_statuses: cLeads.map((l) => l.status),
      has_lost_deal: lost.length > 0,
      has_open_deal: open.length > 0,
      segment: wonAmount
        ? lost.length
          ? "churned"
          : "customer"
        : open.length
          ? "prospect"
          : cLeads.length
            ? "lead"
            : i % 4 === 0
              ? "new"
              : "prospect",
    };
  }
);

export function demoContactDetail(id: string): ContactDetail | null {
  const base = DEMO_CONTACTS.find((c) => c.id === id);
  if (!base) return null;
  const cLeads = DEMO_LEADS.filter((l) => l.contact_id === id);
  return {
    ...base,
    leads: cLeads.map((l) => ({
      id: l.id,
      status: l.status,
      score: l.score,
      source: l.source,
      created_at: l.created_at,
    })),
    deals: DEMO_DEALS.filter((d) => cLeads.some((l) => l.id === d.lead_id)).map(
      (d) => ({
        id: d.id,
        title: d.title,
        amount: d.amount,
        stage: d.stage,
        created_at: d.created_at,
      })
    ),
    interactions: [
      {
        id: "i1",
        kind: "email",
        title: "Welcome email sent",
        detail: "Automated welcome message delivered.",
        date: daysAgo(4).toISOString(),
      },
      {
        id: "i2",
        kind: "call",
        title: "Discovery call",
        detail: "Discussed requirements and timeline.",
        date: daysAgo(9).toISOString(),
      },
    ],
  };
}

export const DEMO_TEMPLATES: EmailTemplate[] = [
  {
    id: "tpl-1",
    name: "Welcome",
    subject: "Welcome to AuroraCRM, {{first_name}}!",
    body: "Hi {{first_name}},\n\nThanks for reaching out — we'll be in touch shortly.\n\n— The AuroraCRM Team",
    created_at: daysAgo(30).toISOString(),
  },
  {
    id: "tpl-2",
    name: "Proposal follow-up",
    subject: "Following up on our proposal",
    body: "Hi {{first_name}},\n\nJust checking in on the proposal — happy to walk through it.\n\n— The AuroraCRM Team",
    created_at: daysAgo(20).toISOString(),
  },
  {
    id: "tpl-3",
    name: "Renewal reminder",
    subject: "Your AuroraCRM plan renews soon",
    body: "Hi {{first_name}},\n\nYour plan renews next month. Let us know if you'd like to adjust anything.\n\n— The AuroraCRM Team",
    created_at: daysAgo(8).toISOString(),
  },
];

export const DEMO_EMAIL_LOGS: EmailLog[] = [
  { subject: "Welcome to AuroraCRM, Ava!", status: "opened", days: 1 },
  { subject: "Following up on our proposal", status: "sent", days: 2 },
  { subject: "Your AuroraCRM plan renews soon", status: "opened", days: 4 },
  { subject: "Welcome to AuroraCRM, Noah!", status: "sent", days: 6 },
  { subject: "Quarterly review invite", status: "failed", days: 9 },
].map((e, i) => ({
  id: `demo-log-${i + 1}`,
  to_email: DEMO_CONTACTS[i].email ?? "customer@example.com",
  subject: e.subject,
  body: "Preview email body.",
  status: e.status as EmailLog["status"],
  created_at: daysAgo(e.days).toISOString(),
  contact: {
    full_name: DEMO_CONTACTS[i].full_name,
    company_name: DEMO_CONTACTS[i].company_name,
  },
}));

export const DEMO_FOLLOW_UPS: FollowUp[] = [
  { subject: "Check in after demo", status: "pending", dueIn: 2 },
  { subject: "Send pricing sheet", status: "pending", dueIn: 5 },
  { subject: "Contract review reminder", status: "sent", dueIn: -3 },
].map((f, i) => ({
  id: `demo-fu-${i + 1}`,
  contact_id: DEMO_CONTACTS[i].id,
  subject: f.subject,
  due_at: daysAgo(-f.dueIn).toISOString(),
  status: f.status as FollowUp["status"],
  created_at: daysAgo(1 + i).toISOString(),
  contact: {
    full_name: DEMO_CONTACTS[i].full_name,
    email: DEMO_CONTACTS[i].email,
  },
}));

export const DEMO_CONTACT_OPTIONS: ContactOption[] = DEMO_CONTACTS.map((c) => ({
  id: c.id,
  full_name: c.full_name,
  email: c.email,
}));

export const DEMO_TICKETS: SupportTicket[] = [
  { subject: "Cannot reset password", priority: "high", status: "open", days: 1 },
  { subject: "Billing invoice mismatch", priority: "urgent", status: "escalated", days: 2 },
  { subject: "API rate limit increase", priority: "medium", status: "open", days: 3 },
  { subject: "Export stuck on Reports", priority: "low", status: "resolved", days: 6 },
  { subject: "SSO configuration help", priority: "medium", status: "resolved", days: 8 },
].map((t, i) => ({
  id: `demo-ticket-${i + 1}`,
  contact_id: DEMO_CONTACTS[i].id,
  conversation_id: null,
  subject: t.subject,
  description: "Sample ticket created from the demo dataset.",
  priority: t.priority as SupportTicket["priority"],
  status: t.status as SupportTicket["status"],
  created_at: daysAgo(t.days).toISOString(),
  contact: {
    full_name: DEMO_CONTACTS[i].full_name,
    company_name: DEMO_CONTACTS[i].company_name,
  },
}));

export const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: "demo-conv-1",
    contact_id: DEMO_CONTACTS[0].id,
    status: "escalated",
    created_at: daysAgo(1).toISOString(),
    contact: {
      full_name: DEMO_CONTACTS[0].full_name,
      email: DEMO_CONTACTS[0].email,
      company_name: DEMO_CONTACTS[0].company_name,
    },
  },
  {
    id: "demo-conv-2",
    contact_id: DEMO_CONTACTS[1].id,
    status: "escalated",
    created_at: daysAgo(2).toISOString(),
    contact: {
      full_name: DEMO_CONTACTS[1].full_name,
      email: DEMO_CONTACTS[1].email,
      company_name: DEMO_CONTACTS[1].company_name,
    },
  },
];

export const DEMO_CONVERSATION_MESSAGES: Record<string, { id: string; conversation_id: string; role: "customer" | "ai" | "agent"; body: string; created_at: string }[]> = {
  "demo-conv-1": [
    { id: "m1", conversation_id: "demo-conv-1", role: "customer", body: "Hi, I can't log in to my account.", created_at: daysAgo(1).toISOString() },
    { id: "m2", conversation_id: "demo-conv-1", role: "ai", body: "It sounds like a login issue 🔐 — try resetting your password from the login page. If that doesn't work, type 'human' and I'll escalate you to a live agent.", created_at: daysAgo(1).toISOString() },
    { id: "m3", conversation_id: "demo-conv-1", role: "customer", body: "human", created_at: daysAgo(1).toISOString() },
  ],
  "demo-conv-2": [
    { id: "m4", conversation_id: "demo-conv-2", role: "customer", body: "I have a billing question about my last invoice.", created_at: daysAgo(2).toISOString() },
    { id: "m5", conversation_id: "demo-conv-2", role: "ai", body: "For billing questions 💳 — you can view all invoices under Account → Billing. If you'd like a refund, type 'human' and I'll bring in our billing team.", created_at: daysAgo(2).toISOString() },
    { id: "m6", conversation_id: "demo-conv-2", role: "customer", body: "I'd like to talk to a person", created_at: daysAgo(2).toISOString() },
  ],
};

export function demoDashboardStats(): DashboardStats {
  const openDeals = DEMO_DEALS.filter((d) =>
    ["prospecting", "qualification", "proposal", "negotiation"].includes(d.stage)
  );
  const monthly = new Map<string, { revenue: number; deals: number }>();
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthly.set(key, { revenue: 0, deals: 0 });
  }
  for (const deal of DEMO_DEALS.filter((d) => d.stage === "won")) {
    const d = new Date(deal.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const bucket = monthly.get(key);
    if (bucket) {
      bucket.revenue += deal.amount;
      bucket.deals += 1;
    }
  }
  return {
    totalCustomers: DEMO_CONTACTS.filter((c) => c.segment === "customer").length + 8,
    totalLeads: DEMO_LEADS.filter((l) => l.status !== "converted" && l.status !== "lost").length,
    activeDeals: openDeals.length,
    totalRevenue: openDeals.reduce((s, d) => s + d.amount, 0),
    salesPerformance: Array.from(monthly.entries()).map(([month, v]) => ({
      month,
      revenue: v.revenue,
      deals: v.deals,
    })),
    recentActivities: [],
  };
}

export function demoReportsData(period: "month" | "year" | "all"): ReportsData {
  const now = new Date();
  const periodStart =
    period === "month"
      ? new Date(now.getFullYear(), now.getMonth(), 1)
      : period === "year"
        ? new Date(now.getFullYear(), 0, 1)
        : new Date(0);

  const inPeriod = <T extends { created_at: string }>(rows: T[]) =>
    rows.filter((r) => new Date(r.created_at) >= periodStart);

  const won = inPeriod(DEMO_DEALS).filter((d) => d.stage === "won");
  const lost = inPeriod(DEMO_DEALS).filter((d) => d.stage === "lost");
  const leads = inPeriod(DEMO_LEADS);
  const converted = leads.filter((l) => l.status === "converted");
  const totalRevenue = won.reduce((s, d) => s + d.amount, 0);

  const buckets = new Map<string, { revenue: number; deals: number; leads: number; converted: number }>();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.set(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, {
      revenue: 0, deals: 0, leads: 0, converted: 0,
    });
  }
  const key = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  for (const d of DEMO_DEALS.filter((x) => x.stage === "won")) {
    const b = buckets.get(key(d.created_at));
    if (b) { b.revenue += d.amount; b.deals += 1; }
  }
  for (const l of DEMO_LEADS) {
    const b = buckets.get(key(l.created_at));
    if (!b) continue;
    b.leads += 1;
    if (l.status === "converted") b.converted += 1;
  }

  const sourceMap = new Map<string, { leads: number; converted: number }>();
  for (const l of leads) {
    const s = l.source ?? "unknown";
    const e = sourceMap.get(s) ?? { leads: 0, converted: 0 };
    e.leads += 1;
    if (l.status === "converted") e.converted += 1;
    sourceMap.set(s, e);
  }

  return {
    periodLabel:
      period === "month"
        ? `${now.toLocaleDateString("en-US", { month: "long", year: "numeric" })} (to date)`
        : period === "year"
          ? `Year ${now.getFullYear()} (to date)`
          : "All time",
    periodStart: periodStart.toISOString(),
    asOf: now.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    totalRevenue,
    totalDeals: inPeriod(DEMO_DEALS).length,
    wonDeals: won.length,
    lostDeals: lost.length,
    winRate: won.length + lost.length > 0 ? Math.round((won.length / (won.length + lost.length)) * 100) : 0,
    avgDealSize: won.length ? Math.round(totalRevenue / won.length) : 0,
    totalLeads: leads.length,
    convertedLeads: converted.length,
    overallConversion: leads.length ? Math.round((converted.length / leads.length) * 100) : 0,
    monthly: Array.from(buckets.entries()).map(([month, b]) => ({
      month,
      revenue: b.revenue,
      deals: b.deals,
      leadsCreated: b.leads,
      leadsConverted: b.converted,
      conversionRate: b.leads ? Math.round((b.converted / b.leads) * 100) : 0,
      current: month === currentKey,
    })),
    bySource: Array.from(sourceMap.entries())
      .map(([source, v]) => ({
        source,
        leads: v.leads,
        converted: v.converted,
        rate: v.leads ? Math.round((v.converted / v.leads) * 100) : 0,
      }))
      .sort((a, b) => b.leads - a.leads),
  };
}
