// Client-safe support types and constants (no server-only imports).

export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "escalated" | "resolved";
export type MessageRole = "customer" | "ai" | "agent";

export const TICKET_PRIORITIES: TicketPriority[] = [
  "low",
  "medium",
  "high",
  "urgent",
];

export const priorityStyles: Record<TicketPriority, string> = {
  low: "bg-white/10 text-white/60 border-white/20",
  medium: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  high: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  urgent: "bg-red-500/15 text-red-300 border-red-400/30",
};

export const statusStyles: Record<TicketStatus, string> = {
  open: "bg-violet-500/15 text-violet-300 border-violet-400/30",
  escalated: "bg-red-500/15 text-red-300 border-red-400/30",
  resolved: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
};

export interface SupportTicket {
  id: string;
  contact_id: string | null;
  conversation_id: string | null;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  created_at: string;
  contact: {
    full_name: string;
    company_name: string | null;
  } | null;
}

export interface Conversation {
  id: string;
  contact_id: string | null;
  status: "active" | "escalated" | "closed";
  created_at: string;
  contact: {
    full_name: string;
    email: string | null;
    company_name: string | null;
  } | null;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  body: string;
  created_at: string;
}
