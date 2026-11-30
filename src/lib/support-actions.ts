"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "./supabase/server";
import { TICKET_PRIORITIES } from "./support-types";
import { allowWrite, PREVIEW_BLOCKED_MESSAGE } from "./preview";

export interface ActionState {
  error?: string;
  success?: boolean;
}

const createTicketSchema = z.object({
  subject: z.string().min(1, "Subject is required").max(200),
  description: z.string().max(5000).or(z.literal("")),
  priority: z.enum(TICKET_PRIORITIES as [string, ...string[]]),
  contact_id: z.string().max(64).or(z.literal("")),
});

const updateTicketSchema = z.object({
  ticketId: z.string().min(1),
  priority: z.enum(TICKET_PRIORITIES as [string, ...string[]]).optional(),
  status: z.enum(["open", "escalated", "resolved"]).optional(),
});

export async function createTicket(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = createTicketSchema.safeParse({
    subject: formData.get("subject"),
    description: formData.get("description") ?? "",
    priority: formData.get("priority") ?? "medium",
    contact_id: formData.get("contact_id") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("support_tickets").insert({
    subject: parsed.data.subject,
    description: parsed.data.description || "",
    priority: parsed.data.priority,
    contact_id: parsed.data.contact_id || null,
  });

  if (error) return { error: `Failed to create ticket: ${error.message}` };

  revalidatePath("/support");
  return { success: true };
}

export async function updateTicket(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const parsed = updateTicketSchema.safeParse({
    ticketId: String(formData.get("ticketId") ?? ""),
    priority: formData.get("priority")
      ? String(formData.get("priority"))
      : undefined,
    status: formData.get("status")
      ? String(formData.get("status"))
      : undefined,
  });

  if (!parsed.success || !parsed.data.ticketId) return;

  const supabase = await createClient();
  const updates: Record<string, string> = { updated_at: new Date().toISOString() };
  if (parsed.data.priority) updates.priority = parsed.data.priority;
  if (parsed.data.status) updates.status = parsed.data.status;

  await supabase
    .from("support_tickets")
    .update(updates)
    .eq("id", parsed.data.ticketId);

  revalidatePath("/support");
}

// --- AI chatbot ---

// Live polling helpers so the admin chat view picks up customer
// messages (e.g. the 'human' escalation) without a manual reload.
export async function fetchConversationsLive() {
  const { getConversations } = await import("./support-data");
  return getConversations();
}

export async function fetchMessagesLive(conversationId: string) {
  const { getMessages } = await import("./support-data");
  return getMessages(conversationId);
}

// Rule-based AI replies. Swap in a real LLM API call here when desired.
const AI_RULES: { keywords: string[]; reply: string }[] = [
  {
    keywords: ["login", "password", "sign in", "locked out", "reset"],
    reply:
      "It sounds like a login issue. Try resetting your password from the login page. If the reset email doesn't arrive, check your spam folder. I can escalate this to a human agent if you're still locked out.",
  },
  {
    keywords: ["billing", "invoice", "charge", "refund", "payment"],
    reply:
      "For billing and invoice questions, I can confirm your latest invoice and payment method. If you need a refund or a plan change, I'll escalate this to our billing team right away.",
  },
  {
    keywords: ["api", "rate limit", "webhook", "integration", "token"],
    reply:
      "For API issues: rate limits reset on a rolling window. If you're consistently hitting limits, I can escalate to request a limit increase for your plan.",
  },
  {
    keywords: ["export", "report", "dashboard", "data"],
    reply:
      "Reports and exports can be generated from the dashboard. If an export is stuck, try re-running it. I'll escalate this if it's still failing.",
  },
  {
    keywords: ["human", "agent", "person", "someone", "escalate"],
    reply:
      "Understood — I'm escalating this conversation to a human agent now. They'll pick it up shortly.",
  },
];

export async function aiReplyFor(message: string): Promise<string> {
  const lower = message.toLowerCase();
  for (const rule of AI_RULES) {
    if (rule.keywords.some((k) => lower.includes(k))) return rule.reply;
  }
  return "Thanks for your message! I've noted it down. Could you share a bit more detail so I can help, or type 'human' and I'll escalate this to a live agent.";
}

export async function sendChatMessage(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const conversationId = String(formData.get("conversationId") ?? "");
  const body = String(formData.get("body") ?? "").trim();

  if (!conversationId || !body) {
    return { error: "Message is required" };
  }

  const supabase = await createClient();

  // Support-team replies go into the chat as "agent" messages.
  // This turns the AI assistant OFF: no automatic AI reply is
  // generated, so the live agent is the face of the conversation
  // until they close it.
  const { error: insertError } = await supabase.from("messages").insert({
    conversation_id: conversationId,
    role: "agent",
    body,
  });
  if (insertError) {
    return { error: `Failed to send message: ${insertError.message}` };
  }

  // Mark the conversation as handled by the live agent (AI off)
  // no matter what state it was in before — the agent's reply
  // always turns the AI assistant off until they close the chat.
  await supabase
    .from("conversations")
    .update({ status: "escalated" })
    .eq("id", conversationId)
    .neq("status", "escalated");

  revalidatePath("/support");
  return { success: true };
}

export async function startConversation(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const contactId = String(formData.get("contact_id") ?? "");

  const supabase = await createClient();
  const { data: conversation, error } = await supabase
    .from("conversations")
    .insert({ contact_id: contactId || null, status: "active" })
    .select("id")
    .single();

  if (error || !conversation) {
    return { error: `Failed to start conversation: ${error?.message}` };
  }

  const { error: msgError } = await supabase.from("messages").insert({
    conversation_id: conversation.id,
    role: "ai",
    body: "Hi! I'm Aurora, your AI assistant. How can I help you today? You can ask about logins, billing, API issues, or type 'human' to talk to a live agent.",
  });

  if (msgError) {
    return { error: `Failed to seed conversation: ${msgError.message}` };
  }

  revalidatePath("/support");
  return { success: true };
}

export async function escalateConversation(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const conversationId = String(formData.get("conversationId") ?? "");
  if (!conversationId) return;

  const supabase = await createClient();

  await supabase
    .from("conversations")
    .update({ status: "escalated" })
    .eq("id", conversationId);

  // Mark related tickets as escalated
  await supabase
    .from("support_tickets")
    .update({ status: "escalated", updated_at: new Date().toISOString() })
    .eq("conversation_id", conversationId);

  revalidatePath("/support");
}

// Closes an escalated conversation on behalf of the live agent:
// sets status to "closed" and leaves a message in the chat that
// the agent exited, so the customer sees it next time they open
// the AI Support Chat bubble.
export async function closeConversation(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const conversationId = String(formData.get("conversationId") ?? "");
  if (!conversationId) return;

  const supabase = await createClient();

  const { data: auth } = await supabase.auth.getUser();
  const agentName =
    (auth?.user?.user_metadata?.full_name as string | undefined) ??
    auth?.user?.email ??
    "A live agent";

  // Closing the chat hands control back to the AI assistant.
  await supabase
    .from("conversations")
    .update({ status: "active" })
    .eq("id", conversationId);

  await supabase.from("messages").insert({
    conversation_id: conversationId,
    role: "agent",
    body: `The live agent has closed / exited this chat. The AI assistant is back online — if you still need help, just send a new message here. — ${agentName}`,
  });

  revalidatePath("/support");
}

// Permanently deletes a conversation (and all of its messages)
// from the support team's list. The customer's AI chat simply
// restarts fresh — their next message creates a new conversation
// where the AI assistant is back on.
export async function deleteConversation(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const conversationId = String(formData.get("conversationId") ?? "");
  if (!conversationId) return;

  const supabase = await createClient();

  await supabase.from("messages").delete().eq("conversation_id", conversationId);
  await supabase.from("conversations").delete().eq("id", conversationId);

  revalidatePath("/support");
}
