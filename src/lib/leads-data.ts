import { createClient } from "./supabase/server";
import type { Lead, SalesRep } from "./lead-types";
import { isPreviewMode } from "./preview";
import { DEMO_LEADS, SALES_REPS } from "./demo-data";
import { connection } from "next/server";

export interface LeadRow {
  id: string;
  contact_id: string | null;
  source: string | null;
  status: Lead["status"];
  score: number;
  assigned_to: string | null;
  created_at: string;
  contact: Lead["contact"];
  profiles: Lead["assignee"];
}

export async function getLeads(): Promise<Lead[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_LEADS;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("leads")
    .select(
      `id, contact_id, source, status, score, assigned_to, created_at,
       contact:contacts!leads_contact_id_fkey(full_name, email, phone, company_name),
       profiles!leads_assigned_to_fkey(full_name)`
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Failed to load leads: ${error.message}`);

  return ((data ?? []) as unknown as LeadRow[]).map((row) => ({
    id: row.id,
    contact_id: row.contact_id,
    source: row.source,
    status: row.status,
    score: row.score ?? 0,
    assigned_to: row.assigned_to,
    created_at: row.created_at,
    contact: row.contact,
    assignee: row.profiles,
  }));
}

export async function getSalesReps(): Promise<SalesRep[]> {
  if (isPreviewMode()) {
    await connection();
    return SALES_REPS;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "sales")
    .order("full_name", { ascending: true })
    .limit(100);

  if (error) return [];
  return (data ?? []) as unknown as SalesRep[];
}
