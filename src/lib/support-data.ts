import { createClient } from "./supabase/server";
import { isPreviewMode } from "./preview";
import { connection } from "next/server";
import {
  DEMO_CONVERSATIONS,
  DEMO_CONVERSATION_MESSAGES,
  DEMO_TICKETS,
} from "./demo-data";
import type {
  Conversation,
  Message,
  SupportTicket,
} from "./support-types";

export interface ConversationRow {
  id: string;
  contact_id: string | null;
  status: Conversation["status"];
  created_at: string;
  contact: {
    full_name: string;
    email: string | null;
    company_name: string | null;
  } | null;
}

export interface TicketRow {
  id: string;
  contact_id: string | null;
  conversation_id: string | null;
  subject: string;
  description: string;
  priority: SupportTicket["priority"];
  status: SupportTicket["status"];
  created_at: string;
  contact: {
    full_name: string;
    company_name: string | null;
  } | null;
}

export async function getConversations(): Promise<Conversation[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_CONVERSATIONS;
  }
  const supabase = await createClient();

  // Only show conversations that the customer escalated to a live agent
  // (they typed "human") — regular AI chats stay hidden from the admin module.
  const { data, error } = await supabase
    .from("conversations")
    .select(
      `id, contact_id, status, created_at,
       contact:contacts!conversations_contact_id_fkey(full_name, email, company_name)`
    )
    .in("status", ["escalated"])
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw new Error(`Failed to load conversations: ${error.message}`);
  return (data ?? []) as unknown as Conversation[];
}

export async function getMessages(
  conversationId: string
): Promise<Message[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_CONVERSATION_MESSAGES[conversationId] ?? [];
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("messages")
    .select("id, conversation_id, role, body, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) throw new Error(`Failed to load messages: ${error.message}`);
  return (data ?? []) as unknown as Message[];
}

export async function getTickets(): Promise<SupportTicket[]> {
  if (isPreviewMode()) {
    await connection();
    return DEMO_TICKETS;
  }
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("support_tickets")
    .select(
      `id, contact_id, conversation_id, subject, description, priority, status, created_at,
       contact:contacts!support_tickets_contact_id_fkey(full_name, company_name)`
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(`Failed to load tickets: ${error.message}`);
  return ((data ?? []) as unknown as TicketRow[]).map((row) => ({
    id: row.id,
    contact_id: row.contact_id,
    conversation_id: row.conversation_id,
    subject: row.subject,
    description: row.description,
    priority: row.priority,
    status: row.status,
    created_at: row.created_at,
    contact: row.contact,
  }));
}
