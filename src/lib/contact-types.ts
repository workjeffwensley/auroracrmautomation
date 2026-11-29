// Client-safe contact types and segmentation helpers (no server-only imports).

export interface Contact {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  created_at: string;
  // Aggregated from leads + deals
  lead_count: number;
  deal_count: number;
  total_deal_amount: number;
  won_deal_amount: number;
  lead_statuses: string[];
  has_lost_deal: boolean;
  has_open_deal: boolean;
}

export interface ContactDetail extends Contact {
  leads: {
    id: string;
    status: string;
    score: number;
    source: string | null;
    created_at: string;
  }[];
  deals: {
    id: string;
    title: string;
    amount: number;
    stage: string;
    created_at: string;
  }[];
  interactions: {
    id: string;
    kind: string;
    title: string;
    detail: string;
    date: string;
  }[];
}

export type Segment = "customer" | "prospect" | "lead" | "churned" | "new";

export const SEGMENT_LABELS: Record<Segment, string> = {
  customer: "Customer",
  prospect: "Prospect",
  lead: "Active Lead",
  churned: "Churned",
  new: "New",
};

const segmentStyles: Record<Segment, string> = {
  customer: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  prospect: "bg-violet-500/15 text-violet-300 border-violet-400/30",
  lead: "bg-teal-500/15 text-teal-300 border-teal-400/30",
  churned: "bg-red-500/15 text-red-300 border-red-400/30",
  new: "bg-sky-500/15 text-sky-300 border-sky-400/30",
};

export function segmentStyle(segment: Segment) {
  return segmentStyles[segment];
}

/**
 * Segment a contact based on their leads/deals:
 * - customer: has a won deal
 * - churned: had a won deal but also a lost deal
 * - prospect: has open deals
 * - lead: has active (non-terminal) leads
 * - new: created in the last 30 days
 */
export function segmentContact(c: Contact, now: number = Date.now()): Segment {
  const statusSet = new Set(c.lead_statuses);
  if (c.won_deal_amount > 0 && !c.has_lost_deal) return "customer";
  if (c.won_deal_amount > 0 && c.has_lost_deal) return "churned";
  if (c.has_open_deal) return "prospect";
  if (
    ["new", "contacted", "qualified", "proposal_sent", "negotiation"].some(
      (s) => statusSet.has(s)
    )
  ) {
    return "lead";
  }
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
  if (new Date(c.created_at).getTime() > thirtyDaysAgo) return "new";
  return "prospect";
}
