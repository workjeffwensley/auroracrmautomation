// Client-safe email types and constants (no server-only imports).

export type EmailStatus = "sent" | "queued" | "failed" | "opened";

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  created_at: string;
}

export interface EmailLog {
  id: string;
  to_email: string;
  subject: string;
  body: string;
  status: EmailStatus;
  created_at: string;
  contact: {
    full_name: string;
    company_name: string | null;
  } | null;
}

export interface FollowUp {
  id: string;
  contact_id: string | null;
  subject: string;
  due_at: string;
  status: "pending" | "sent" | "cancelled";
  created_at: string;
  contact: {
    full_name: string;
    email: string | null;
  } | null;
}

export interface ContactOption {
  id: string;
  full_name: string;
  email: string | null;
}

export const EMAIL_STATUSES: EmailStatus[] = [
  "sent",
  "queued",
  "failed",
  "opened",
];

export const statusStyles: Record<EmailStatus, string> = {
  sent: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  queued: "bg-sky-500/15 text-sky-300 border-sky-400/30",
  failed: "bg-red-500/15 text-red-300 border-red-400/30",
  opened: "bg-violet-500/15 text-violet-300 border-violet-400/30",
};
