import { createClient } from "./supabase/server";
import { isPreviewMode } from "./preview";
import { connection } from "next/server";
import {
  DEMO_TEMPLATES,
  DEMO_CONTACT_OPTIONS,
  DEMO_EMAIL_LOGS,
  DEMO_FOLLOW_UPS,
} from "./demo-data";
import type {
  ContactOption,
  EmailLog,
  EmailTemplate,
  FollowUp,
} from "./email-types";

export async function getTemplates(): Promise<EmailTemplate[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_TEMPLATES;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("email_templates")
    .select("id, name, subject, body, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(`Failed to load templates: ${error.message}`);
  return (data ?? []) as unknown as EmailTemplate[];
}

export async function getContacts(): Promise<ContactOption[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_CONTACT_OPTIONS;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("contacts")
    .select("id, full_name, email")
    .order("full_name", { ascending: true })
    .limit(200);

  if (error) return [];
  return (data ?? []) as unknown as ContactOption[];
}

export async function getEmailLogs(): Promise<EmailLog[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_EMAIL_LOGS;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("email_logs")
    .select(
      `id, to_email, subject, body, status, created_at,
       contact:contacts!email_logs_contact_id_fkey(full_name, company_name)`
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) throw new Error(`Failed to load email logs: ${error.message}`);
  return (data ?? []) as unknown as EmailLog[];
}

export async function getFollowUps(): Promise<FollowUp[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_FOLLOW_UPS;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("follow_ups")
    .select(
      `id, contact_id, subject, due_at, status, created_at,
       contact:contacts!follow_ups_contact_id_fkey(full_name, email)`
    )
    .order("due_at", { ascending: true })
    .limit(100);

  if (error) throw new Error(`Failed to load follow-ups: ${error.message}`);
  return (data ?? []) as unknown as FollowUp[];
}
