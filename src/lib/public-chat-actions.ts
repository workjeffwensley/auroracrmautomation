"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "./supabase/server";
import { allowWrite, PREVIEW_BLOCKED_MESSAGE, isPreviewMode } from "./preview";

// AI support chat actions for the Aurora customer website.
// Login IS required: conversations are tied to the signed-in
// customer's auth session (the conversation cookie is just a
// convenience so the chat survives page reloads), and the
// customer's full name is attached to the conversation so the
// support team can see who they are talking to in the CRM.

export interface PublicChatState {
  error?: string;
  success?: boolean;
  status?: string;
}

export interface PublicMessage {
  id: string;
  role: "customer" | "ai" | "agent";
  body: string;
  created_at: string;
}

export async function getOrCreateVisitorConversation(): Promise<
  { id: string } | { error: string }
> {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const existing = cookieStore.get("aurora_chat_conversation")?.value;

  const supabase = await createClient();

  // Read-only preview: don't create conversations/contacts behind the
  // scenes. An existing conversation can still be viewed if it exists.
  if (isPreviewMode()) {
    if (existing) {
      const { data } = await supabase
        .from("conversations")
        .select("id")
        .eq("id", existing)
        .maybeSingle();
      if (data) return { id: data.id };
    }
    return { error: PREVIEW_BLOCKED_MESSAGE };
  }

  // The AI Support Chat is only available to signed-in customers.
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user ?? null;
  if (!user) {
    return {
      error: "Please sign in to use the AI Support Chat.",
    };
  }

  // The AI Support Chat requires the customer to have submitted
  // an inquiry — check the leads pipeline for their contact record.
  const email = user.email?.toLowerCase() ?? "";
  const { data: inquiryContact } = email
    ? await supabase
        .from("contacts")
        .select("id, full_name")
        .ilike("email", email)
        .maybeSingle()
    : { data: null };
  if (!inquiryContact) {
    return {
      error:
        "The AI Support Chat opens after you submit an inquiry. Use the inquiry form first!",
    };
  }

  // Find the customer's CRM contact record by email so the
  // support team sees the full name next to this conversation.
  // If no contact exists yet, create one so the name always
  // reflects in the Aurora AI Assistant (especially when the
  // customer types "human" and a live agent picks it up).
  // The customer's full name comes from the contact/lead record
  // created when they submitted the inquiry (falls back to the
  // signup metadata).
  let contactId: string | null = inquiryContact?.id ?? null;
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ?? null;

  // Always store a real full name, never a username/email handle.
  const looksLikeUsername = (name: string | null | undefined): boolean => {
    if (!name) return true;
    const trimmed = name.trim();
    if (!trimmed.includes(" ")) return true;
    if (/\d/.test(trimmed)) return true;
    if (/\b\w{4,}\b/.test(trimmed.replace(/[aeiouAEIOU ]/g, ""))) return true;
    return false;
  };

  const nameFromEmail = (() => {
    const handle = email.split("@")[0];
    const parts = handle
      .replace(/\d+$/g, "")
      .split(/[._\-]+|(?<=[a-z])(?=[A-Z])/)
      .filter((p) => p.length >= 2);
    if (parts.length === 0) return "Aurora Customer";
    return parts
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
      .join(" ");
  })();

  const resolvedName = looksLikeUsername(fullName) ? nameFromEmail : fullName!.trim();

  // Prefer the full name recorded on the inquiry contact record.
  const contactFullName = (inquiryContact as { full_name?: string } | null)?.full_name;
  const displayName =
    contactFullName && !looksLikeUsername(contactFullName)
      ? contactFullName
      : resolvedName;

  if (email) {
    const { data: contact } = await supabase
      .from("contacts")
      .select("id, full_name, company_name")
      .ilike("email", email)
      .maybeSingle();
    contactId = contact?.id ?? inquiryContact?.id ?? null;

    if (contactId && contact && !contact.full_name) {
      // Backfill the full name on an existing chat contact.
      await supabase
        .from("contacts")
        .update({ full_name: displayName })
        .eq("id", contactId);
    }

    if (!contactId) {
      const { data: newContact } = await supabase
        .from("contacts")
        .insert({
          full_name: resolvedName,
          email,
          source: "aurora chat",
        })
        .select("id")
        .single();
      contactId = newContact?.id ?? null;
    }
  }

  if (existing) {
    const { data } = await supabase
      .from("conversations")
      .select("id, contact_id")
      .eq("id", existing)
      .maybeSingle();
    if (data) {
      // Self-heal: link the customer's contact to the conversation
      // if it was created before name-linking existed.
      if (!data.contact_id && contactId) {
        await supabase
          .from("conversations")
          .update({ contact_id: contactId })
          .eq("id", data.id);
      }
      return { id: data.id };
    }
  }

  const { data: conversation, error } = await supabase
    .from("conversations")
    .insert({
      status: "active",
      channel: "web",
      contact_id: contactId,
    })
    .select("id")
    .single();

  if (error || !conversation) {
    return { error: `Failed to start conversation: ${error?.message}` };
  }

  cookieStore.set("aurora_chat_conversation", conversation.id, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30, // keep the visitor's chat for 30 days
  });

  const { error: msgError } = await supabase.from("messages").insert({
    conversation_id: conversation.id,
    role: "ai",
    body: `Hi${displayName ? ` ${displayName}` : " there"}! 👋 I'm Aurora, the AI support assistant. I can see your inquiry, so our team will know who they're chatting with if you ever type 'human'. Ask me anything about your account, billing, logins, or the API!`,
  });

  if (msgError) {
    return { error: `Failed to start chat: ${msgError.message}` };
  }

  return { id: conversation.id };
}

export async function getVisitorMessages(): Promise<
  { messages: PublicMessage[]; status: string } | { error: string }
> {
  const conv = await getOrCreateVisitorConversation();
  if ("error" in conv) return { messages: [], error: conv.error };

  // Preview mode never creates a chat, so an empty locked chat is a
  // normal state rather than a failure.
  if (isPreviewMode()) {
    return { messages: [], status: "active" };
  }

  const supabase = await createClient();
  const { data: convRow } = await supabase
    .from("conversations")
    .select("status")
    .eq("id", conv.id)
    .maybeSingle();
  const status = convRow?.status ?? "active";

  const { data, error } = await supabase
    .from("messages")
    .select("id, role, body, created_at")
    .eq("conversation_id", conv.id)
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) return { messages: [], error: error.message };
  return {
    messages: (data ?? []) as PublicMessage[],
    status,
  };
}

const messageSchema = z
  .string()
  .trim()
  .min(1, "Message is required")
  .max(2000);

// Rule-based AI engine shared with the CRM support module.
const AI_RULES: { keywords: string[]; reply: string }[] = [
  {
    keywords: ["login", "password", "sign in", "signin", "locked out", "reset", "2fa", "mfa"],
    reply:
      "It sounds like a login issue 🔐 — try resetting your password from the login page. If the reset email doesn't arrive within 5 minutes, check your spam folder. If you're still locked out, type 'human' and I'll escalate you to a live agent.",
  },
  {
    keywords: ["billing", "invoice", "charge", "refund", "payment", "subscription", "plan", "price", "pricing"],
    reply:
      "For billing questions 💳 — you can view all invoices under Account → Billing. Refunds are processed within 5–7 business days. If you'd like a plan change or a refund request, type 'human' and I'll bring in our billing team.",
  },
  {
    keywords: ["api", "rate limit", "webhook", "integration", "token", "endpoint", "sdk"],
    reply:
      "API notes 🧩 — rate limits reset on a rolling 60-second window, and API keys can be rotated under Settings → API. If you're consistently hitting limits, type 'human' and I'll request a limit increase for your plan.",
  },
  {
    keywords: ["export", "report", "dashboard", "data", "csv", "download"],
    reply:
      "Reports and exports 📊 can be generated from your dashboard under Reports → Export. If an export is stuck, try re-running it — if it keeps failing, type 'human' and I'll escalate to our engineering team.",
  },
  {
    keywords: ["bug", "broken", "error", "crash", "not working", "issue", "problem", "fail"],
    reply:
      "Sorry you're hitting that! 🛠 Could you share the exact error message and what you were doing when it happened? That helps me troubleshoot — or type 'human' and I'll escalate right away.",
  },
  {
    keywords: ["human", "agent", "person", "someone", "escalate", "talk to", "representative"],
    reply:
      "Understood — connecting you with a live agent now 👋. They can see your name and this full conversation, and will reply right here in this chat. You're now chatting with the Aurora support team!",
  },
  {
    keywords: ["hello", "hi", "hey", "help", "support"],
    reply:
      "Hello! 😊 How can I help you today? I can answer questions about logins, billing, the API, reports, or connect you with a human agent — just ask!",
  },
  {
    keywords: ["thank", "thanks", "great", "awesome", "perfect"],
    reply:
      "You're very welcome! 🎉 If anything else comes up, just ask — I'm here 24/7. Have a great day!",
  },
];

export async function aiReplyFor(message: string): Promise<string> {
  const lower = message.toLowerCase();
  for (const rule of AI_RULES) {
    if (rule.keywords.some((k) => lower.includes(k))) return rule.reply;
  }
  return "Thanks for your message! I've noted it down 📝. Could you share a bit more detail so I can help — or type 'human' and I'll escalate this to a live agent.";
}

export async function sendPublicChatMessage(
  _prev: PublicChatState,
  formData: FormData
): Promise<PublicChatState> {
  const body = messageSchema.safeParse(String(formData.get("body") ?? ""));
  if (!body.success) {
    return { error: body.error.issues[0]?.message ?? "Message is required" };
  }
  const text = body.data;

  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };

  const conv = await getOrCreateVisitorConversation();
  if ("error" in conv) return { error: conv.error };

  const supabase = await createClient();

  const { error: insertError } = await supabase.from("messages").insert({
    conversation_id: conv.id,
    role: "customer",
    body: text,
  });
  if (insertError) {
    return { error: `Failed to send message: ${insertError.message}` };
  }

  // If the live agent closed this chat, reopen it when the
  // customer sends a new message.
  await supabase
    .from("conversations")
    .update({ status: "active" })
    .eq("id", conv.id)
    .in("status", ["closed"]);

  const { data: convRow } = await supabase
    .from("conversations")
    .select("status")
    .eq("id", conv.id)
    .maybeSingle();
  let status = convRow?.status ?? "active";

  // Auto-escalate when the customer asks for a human — BEFORE any AI
  // reply so the AI assistant is truly off once they type "human".
  const wantsHuman = ["human", "agent", "person", "representative", "escalate", "talk to"].some(
    (k) => text.toLowerCase().includes(k)
  );
  if (wantsHuman) {
    // AI assistant off — the live agent takes over the chat.
    // The DB check constraint allows "escalated" (not "agent_active")
    // for a human handoff.
    await supabase
      .from("conversations")
      .update({ status: "escalated" })
      .eq("id", conv.id);
    // The escalated conversation must show up on the admin side
    // (AI Assistant Support module) immediately.
    revalidatePath("/support");
    status = "escalated";
    return { success: true, status };
  }

  // While the live agent is handling this chat (AI off — either
  // waiting for the agent after 'human', or actively replying),
  // the customer's message is stored for the agent — no AI reply.
  if (status === "escalated") {
    return { success: true, status };
  }

  const reply = await aiReplyFor(text);
  const { error: aiError } = await supabase.from("messages").insert({
    conversation_id: conv.id,
    role: "ai",
    body: reply,
  });
  if (aiError) {
    return { error: `AI reply failed: ${aiError.message}` };
  }

  return { success: true, status };
}

// Returns the signed-in customer's identity for the chat UI
// (null when the visitor is not logged in).
export async function getChatCustomer(): Promise<{
  fullName: string | null;
  email: string | null;
  hasInquiry: boolean;
} | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data?.user ?? null;
  if (!user) return null;

  // The AI Support Chat requires the customer to have submitted
  // an inquiry (i.e. they exist in the CRM leads pipeline).
  let hasInquiry = false;
  const email = user.email?.toLowerCase() ?? "";
  if (email) {
    const { data: contact } = await supabase
      .from("contacts")
      .select("id")
      .ilike("email", email)
      .maybeSingle();
    if (contact) {
      const { data: lead } = await supabase
        .from("leads")
        .select("id")
        .eq("contact_id", contact.id)
        .limit(1)
        .maybeSingle();
      hasInquiry = Boolean(lead);
    }
  }

  return {
    fullName:
      (user.user_metadata?.full_name as string | undefined) ?? null,
    email: user.email ?? null,
    hasInquiry,
  };
}
