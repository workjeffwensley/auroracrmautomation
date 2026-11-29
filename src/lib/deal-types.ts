// Client-safe deal types and constants (no server-only imports).

export type DealStage =
  | "prospecting"
  | "qualification"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export const DEAL_STAGES: DealStage[] = [
  "prospecting",
  "qualification",
  "proposal",
  "negotiation",
  "won",
  "lost",
];

export const OPEN_STAGES: DealStage[] = [
  "prospecting",
  "qualification",
  "proposal",
  "negotiation",
];

export const STAGE_LABELS: Record<DealStage, string> = {
  prospecting: "Prospecting",
  qualification: "Qualification",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export interface Deal {
  id: string;
  lead_id: string | null;
  title: string;
  amount: number;
  stage: DealStage;
  created_at: string;
  lead: {
    contact: {
      full_name: string;
      company_name: string | null;
    } | null;
  } | null;
  owner: {
    full_name: string;
  } | null;
}
