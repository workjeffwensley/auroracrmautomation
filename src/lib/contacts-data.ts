import { createClient } from "./supabase/server";
import type { Contact, ContactDetail } from "./contact-types";
import { segmentContact } from "./contact-types";
import { isPreviewMode } from "./preview";
import { DEMO_CONTACTS, demoContactDetail } from "./demo-data";
import { connection } from "next/server";

export async function getContacts(): Promise<
  (Contact & { segment: ReturnType<typeof segmentContact> })[]
> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_CONTACTS as unknown as (Contact & {
      segment: ReturnType<typeof segmentContact>;
    })[];
  }
  const supabase = await createClient();

  const { data: contacts, error } = await supabase
    .from("contacts")
    .select("id, full_name, email, phone, company_name, created_at")
    .order("created_at", { ascending: false })
    .limit(300);

  if (error) throw new Error(`Failed to load contacts: ${error.message}`);
  const rows = contacts ?? [];

  const [leadRows, dealRows] = await Promise.all([
    supabase.from("leads").select("id, contact_id, status"),
    supabase.from("deals").select("lead_id, amount, stage"),
  ]);

  const leadsByContact = new Map<string, string[]>();
  const leadContact = new Map<string, string>();
  for (const l of leadRows.data ?? []) {
    if (!l.contact_id) continue;
    leadContact.set(l.id, l.contact_id);
    const list = leadsByContact.get(l.contact_id) ?? [];
    list.push(l.status);
    leadsByContact.set(l.contact_id, list);
  }

  const dealsByContact = new Map<
    string,
    { amount: number; stage: string }[]
  >();
  for (const d of dealRows.data ?? []) {
    const contactId = d.lead_id ? leadContact.get(d.lead_id) : undefined;
    if (!contactId) continue;
    const list = dealsByContact.get(contactId) ?? [];
    list.push({ amount: Number(d.amount) || 0, stage: d.stage });
    dealsByContact.set(contactId, list);
  }

  const mapped = rows.map((row) => {
    const leadStatuses = leadsByContact.get(row.id) ?? [];
    const deals = dealsByContact.get(row.id) ?? [];
    const wonAmount = deals
      .filter((d) => d.stage === "won")
      .reduce((sum, d) => sum + d.amount, 0);
    const totalAmount = deals.reduce((sum, d) => sum + d.amount, 0);

    return {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      phone: row.phone,
      company_name: row.company_name,
      created_at: row.created_at,
      lead_count: leadStatuses.length,
      deal_count: deals.length,
      total_deal_amount: totalAmount,
      won_deal_amount: wonAmount,
      lead_statuses: Array.from(new Set(leadStatuses)),
      has_lost_deal: deals.some((d) => d.stage === "lost"),
      has_open_deal: deals.some((d) =>
        ["prospecting", "qualification", "proposal", "negotiation"].includes(
          d.stage
        )
      ),
    };
  });

  // Segments are computed here in the data layer (server-side, at
  // request time) — never in a client component, where Date.now()
  // inside segmentContact is an unstable value during prerendering.
  return mapped.map((c) => ({ ...c, segment: segmentContact(c) }));
}

export async function getContactDetail(
  contactId: string
): Promise<ContactDetail | null> {
  if (isPreviewMode()) {
    await connection();
    return demoContactDetail(contactId);
  }
  const supabase = await createClient();

  const { data: contact, error } = await supabase
    .from("contacts")
    .select("id, full_name, email, phone, company_name, created_at")
    .eq("id", contactId)
    .single();

  if (error || !contact) return null;

  const { data: leadRows } = await supabase
    .from("leads")
    .select("id, status, score, source, created_at")
    .eq("contact_id", contactId)
    .order("created_at", { ascending: false });

  const leadIds = (leadRows ?? []).map((l) => l.id);

  const { data: dealRows } = leadIds.length
    ? await supabase
        .from("deals")
        .select("id, title, amount, stage, created_at")
        .in("lead_id", leadIds)
        .order("created_at", { ascending: false })
    : { data: [] };

  // Interaction history: derive a timeline from leads + deals touching this contact.
  const interactions: ContactDetail["interactions"] = [
    ...(leadRows ?? []).map((l) => ({
      id: `lead-${l.id}`,
      kind: "lead",
      title: `Lead ${l.status.replace("_", " ")}`,
      detail: `Source: ${l.source ?? "unknown"} · AI score ${l.score}`,
      date: l.created_at,
    })),
    ...(dealRows ?? []).map((d) => ({
      id: `deal-${d.id}`,
      kind: "deal",
      title: `Deal: ${d.title}`,
      detail: `Stage: ${d.stage} · $${(Number(d.amount) || 0).toLocaleString()}`,
      date: d.created_at,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const deals = (dealRows ?? []).map((d) => ({
    ...d,
    amount: Number(d.amount) || 0,
  }));

  return {
    id: contact.id,
    full_name: contact.full_name,
    email: contact.email,
    phone: contact.phone,
    company_name: contact.company_name,
    created_at: contact.created_at,
    lead_count: (leadRows ?? []).length,
    deal_count: deals.length,
    total_deal_amount: deals.reduce((sum, d) => sum + d.amount, 0),
    won_deal_amount: deals
      .filter((d) => d.stage === "won")
      .reduce((sum, d) => sum + d.amount, 0),
    lead_statuses: Array.from(new Set((leadRows ?? []).map((l) => l.status))),
    has_lost_deal: deals.some((d) => d.stage === "lost"),
    has_open_deal: deals.some((d) =>
      ["prospecting", "qualification", "proposal", "negotiation"].includes(
        d.stage
      )
    ),
    leads: (leadRows ?? []) as unknown as ContactDetail["leads"],
    deals: deals as unknown as ContactDetail["deals"],
    interactions,
  };
}
