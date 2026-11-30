"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "./supabase/server";
import { LEAD_STATUSES } from "./lead-types";
import { allowWrite, PREVIEW_BLOCKED_MESSAGE } from "./preview";

const createLeadSchema = z.object({
  full_name: z.string().min(1, "Name is required").max(120),
  email: z.string().email("Invalid email").max(200).or(z.literal("")),
  phone: z.string().max(40).or(z.literal("")),
  company_name: z.string().max(120).or(z.literal("")),
  source: z.string().max(80).or(z.literal("")),
  status: z.enum(LEAD_STATUSES as [string, ...string[]]),
});

export interface ActionState {
  error?: string;
  success?: boolean;
}

export async function createLead(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = createLeadSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    company_name: formData.get("company_name"),
    source: formData.get("source"),
    status: formData.get("status") ?? "new",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  // Leads point at a contact record — upsert the contact first.
  const { data: contact, error: contactError } = await supabase
    .from("contacts")
    .insert({
      full_name: parsed.data.full_name,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      company_name: parsed.data.company_name || null,
    })
    .select("id")
    .single();

  if (contactError || !contact) {
    return { error: `Failed to create contact: ${contactError?.message}` };
  }

  const { error: leadError } = await supabase.from("leads").insert({
    contact_id: contact.id,
    source: parsed.data.source || null,
    status: parsed.data.status,
  });

  if (leadError) return { error: `Failed to create lead: ${leadError.message}` };

  revalidatePath("/leads");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function assignLead(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const leadId = String(formData.get("leadId") ?? "");
  const repId = String(formData.get("repId") ?? "");

  if (!leadId) return;

  const supabase = await createClient();
  await supabase
    .from("leads")
    .update({ assigned_to: repId || null })
    .eq("id", leadId);

  revalidatePath("/leads");
}

export async function deleteLead(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const leadId = String(formData.get("leadId") ?? "");
  if (!leadId) return;

  const supabase = await createClient();
  await supabase.from("leads").delete().eq("id", leadId);

  revalidatePath("/leads");
  revalidatePath("/dashboard");
}

export async function updateLeadStatus(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const leadId = String(formData.get("leadId") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!leadId || !(LEAD_STATUSES as string[]).includes(status)) return;

  const supabase = await createClient();
  await supabase.from("leads").update({ status }).eq("id", leadId);

  revalidatePath("/leads");
  revalidatePath("/dashboard");
}
