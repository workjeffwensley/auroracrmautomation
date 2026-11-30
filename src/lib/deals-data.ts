import { createClient } from "./supabase/server";
import type { Deal, DealStage } from "./deal-types";
import { isPreviewMode } from "./preview";
import { DEMO_DEALS } from "./demo-data";
import { connection } from "next/server";

export interface DealRow {
  id: string;
  lead_id: string | null;
  title: string;
  amount: number | string | null;
  stage: DealStage;
  created_at: string;
  lead: {
    contact: {
      full_name: string;
      company_name: string | null;
    } | null;
    profiles: {
      full_name: string;
    } | null;
  } | null;
}

export async function getDeals(): Promise<Deal[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_DEALS;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("deals")
    .select(
      `id, lead_id, title, amount, stage, created_at,
       lead:leads!deals_lead_id_fkey(
         contact:contacts!leads_contact_id_fkey(full_name, company_name),
         profiles!leads_assigned_to_fkey(full_name)
       )`
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Failed to load deals: ${error.message}`);

  return ((data ?? []) as unknown as DealRow[]).map((row) => ({
    id: row.id,
    lead_id: row.lead_id,
    title: row.title,
    amount: Number(row.amount) || 0,
    stage: row.stage,
    created_at: row.created_at,
    lead: row.lead
      ? {
          contact: row.lead.contact,
          profiles: row.lead.profiles,
        }
      : null,
    owner: row.lead?.profiles ?? null,
  }));
}

export async function getDealLeads(): Promise<
  { id: string; name: string; assigned_to: string | null }[]
> {
  if (isPreviewMode()) {
    return DEMO_DEALS.map((d) => ({
      id: d.lead_id ?? d.id,
      name: d.lead?.contact?.full_name ?? "Unknown lead",
      assigned_to: null,
    }));
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("leads")
    .select(
      `id, assigned_to,
       contact:contacts!leads_contact_id_fkey(full_name, company_name)`
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) return [];

  return ((data ?? []) as unknown as {
    id: string;
    assigned_to: string | null;
    contact: { full_name: string; company_name: string | null } | null;
  }[]).map((row) => ({
    id: row.id,
    name: row.contact?.full_name ?? "Unnamed lead",
    assigned_to: row.assigned_to,
  }));
}
