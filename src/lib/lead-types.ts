// Client-safe lead/contact types and constants (no server-only imports).

export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "proposal_sent"
  | "negotiation"
  | "converted"
  | "lost";

export const LEAD_STATUSES: LeadStatus[] = [
  "new",
  "contacted",
  "qualified",
  "proposal_sent",
  "negotiation",
  "converted",
  "lost",
];

export interface Lead {
  id: string;
  contact_id: string | null;
  source: string | null;
  status: LeadStatus;
  score: number;
  assigned_to: string | null;
  created_at: string;
  // Joined from contacts
  contact: {
    full_name: string;
    email: string | null;
    phone: string | null;
    company_name: string | null;
  } | null;
  // Joined from profiles
  assignee: {
    full_name: string;
  } | null;
}

export interface SalesRep {
  id: string;
  full_name: string;
}
