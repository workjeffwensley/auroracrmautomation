"use client";

import { useEffect, useRef, useState, useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  sendChatMessage,
  startConversation,
  escalateConversation,
  closeConversation,
  deleteConversation,
  fetchConversationsLive,
  fetchMessagesLive,
  type ActionState,
} from "../../src/lib/support-actions";
import type { Conversation, Message } from "../../src/lib/support-types";
import { isPreviewMode, PREVIEW_BLOCKED_MESSAGE } from "../../src/lib/preview";
import { Bot, Send, User, UserPlus, ArrowUpCircle, X, Trash2 } from "lucide-react";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function SubmitButton({ pendingLabel }: { pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Send message"
      className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 p-2 text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      <Send className="h-4 w-4" />
      <span className="sr-only">{pendingLabel}</span>
    </button>
  );
}

export default function Chatbot({
  conversations,
  contacts,
  activeConversationId,
  messages,
}: {
  conversations: Conversation[];
  contacts: { id: string; full_name: string }[];
  activeConversationId: string | null;
  messages: Message[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    activeConversationId
  );
  const [showNew, setShowNew] = useState(false);
  const [liveConversations, setLiveConversations] = useState<Conversation[]>(conversations);
  const [liveMessages, setLiveMessages] = useState<Message[] | null>(messages);
  const bottomRef = useRef<HTMLDivElement>(null);
  const knownConvIds = useRef<string>(conversations.map((c) => c.id).join(","));

  // Poll for new conversations and refresh messages of the selected
  // conversation, so a customer escalating with "human" shows up with
  // their full history — without the agent reloading the page.
  useEffect(() => {
    const poll = async () => {
      try {
        const convs = await fetchConversationsLive();
        const known = knownConvIds.current;
        const nextKnown = convs.map((c) => c.id).join(",");
        setLiveConversations(convs);
        const newConv = convs.find((c) => !known.split(",").includes(c.id));
        if (newConv && nextKnown !== known) {
          // A new conversation appeared — auto-open it.
          setSelectedId(newConv.id);
          setLiveMessages(await fetchMessagesLive(newConv.id));
        }
        knownConvIds.current = nextKnown;
        const currentId = selectedId ?? newConv?.id;
        if (currentId) {
          const msgs = await fetchMessagesLive(currentId);
          setLiveMessages((prev) =>
            JSON.stringify(prev?.map((m) => m.id)) === JSON.stringify(msgs.map((m) => m.id))
              ? prev
              : msgs
          );
        }
      } catch {
        // transient network/auth issue — retry on the next tick
      }
    };
    poll();
    const id = setInterval(poll, 5000);
    return () => clearInterval(id);
  }, [selectedId]);

  const active = liveConversations.find((c) => c.id === selectedId) ?? null;
  const shownMessages = liveMessages ?? messages;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [shownMessages.length, selectedId]);

  const [state, formAction] = useActionState<ActionState, FormData>(
    (prev, formData) => sendChatMessage(prev, formData),
    {}
  );

  const [newState, newAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await startConversation(prev, formData);
      if (result.success) setShowNew(false);
      return result;
    },
    {}
  );

  return (
    <div className="card flex h-[520px] flex-col overflow-hidden p-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-teal-400">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">
              Aurora AI Assistant
            </h2>
            <p className="text-[11px] text-white/40">
              {active
                ? `Chat with ${active.contact?.full_name ?? "anonymous"}`
                : "No conversation selected"}
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowNew(true)}
          disabled={isPreviewMode()}
          title={isPreviewMode() ? PREVIEW_BLOCKED_MESSAGE : undefined}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <UserPlus className="h-3.5 w-3.5" /> New chat
        </button>
      </div>

      {/* Conversation picker */}
      {liveConversations.length > 0 && (
        <div className="flex gap-2 overflow-x-auto border-b border-white/10 px-4 py-2">
          {liveConversations.map((c) => (
            <div
              key={c.id}
              className="flex shrink-0 items-center gap-1"
            >
              <button
                onClick={() => setSelectedId(c.id)}
                className={`rounded-full border px-3 py-1 text-[11px] transition-colors ${selectedId === c.id
                    ? "border-teal-400/40 bg-teal-500/15 text-teal-300"
                    : "border-white/10 text-white/50 hover:bg-white/5"
                  }`}
              >
                {c.contact?.full_name ?? "Anonymous"}
                {c.status === "escalated" && " 🔴"}
              </button>
              {/* Close / exit chat — hands back to the AI */}
              {c.status === "escalated" && (
                <form action={closeConversation}>
                  <input type="hidden" name="conversationId" value={c.id} />
                  <button
                    type="submit"
                    title={`Close chat with ${c.contact?.full_name ?? "this customer"} — the AI assistant turns back on`}
                    aria-label={`Close chat with ${c.contact?.full_name ?? "this customer"}`}
                    className="rounded-full border border-red-400/30 p-1 text-red-300 transition-colors hover:bg-red-500/20"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </form>
              )}
              {/* Delete — removes the whole conversation permanently */}
              <form
                action={deleteConversation}
                onSubmit={(e) => {
                  if (
                    !window.confirm(
                      `Delete the whole conversation with ${c.contact?.full_name ?? "this customer"}? This permanently removes all messages and cannot be undone.`
                    )
                  ) {
                    e.preventDefault();
                  }
                }}
              >
                <input type="hidden" name="conversationId" value={c.id} />
                <button
                  type="submit"
                  title={`Delete conversation with ${c.contact?.full_name ?? "this customer"} — the customer's chat restarts fresh with the AI back on`}
                  aria-label={`Delete conversation with ${c.contact?.full_name ?? "this customer"}`}
                  className="rounded-full border border-white/15 p-1 text-white/40 transition-colors hover:border-red-400/40 hover:bg-red-500/20 hover:text-red-300"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {!active ? (
          <p className="py-10 text-center text-sm text-white/40">
            Start a new chat to talk with the AI assistant.
          </p>
        ) : shownMessages.length === 0 ? (
          <p className="py-10 text-center text-sm text-white/40">
            No messages yet.
          </p>
        ) : (
          shownMessages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-2 ${m.role === "customer" ? "justify-end" : "justify-start"}`}
            >
              {m.role === "ai" && (
                <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-teal-400">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
              )}
              <div
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${m.role === "customer"
                    ? "bg-gradient-to-r from-violet-600/80 to-teal-500/70 text-white"
                    : m.role === "agent"
                      ? "bg-amber-500/15 text-amber-100"
                      : "bg-white/[0.06] text-white/90"
                  }`}
              >
                <p className="whitespace-pre-wrap">{m.body}</p>
              </div>
              {m.role === "customer" && (
                <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <User className="h-3.5 w-3.5 text-white/60" />
                </div>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Escalate */}
      {active && active.status === "active" && (
        <form action={escalateConversation} className="px-4 pb-2">
          <input type="hidden" name="conversationId" value={active.id} />
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
          >
            <ArrowUpCircle className="h-3.5 w-3.5" />
            Escalate to human agent
          </button>
        </form>
      )}

      {/* AI off while the live agent is handling this chat */}
      {active && active.status === "escalated" && (
        <div className="mx-4 mb-2 flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <Bot className="h-3.5 w-3.5 shrink-0" />
          <span>
            AI Assistant is <strong>OFF</strong> — {active.contact?.full_name ?? "this customer"} is talking with you as a live agent. Click ✕ to close (AI back on) or 🗑 to delete the whole conversation.
          </span>
        </div>
      )}

      {/* Composer */}
      {active && (
        <form action={formAction} className="flex items-center gap-2 border-t border-white/10 px-4 py-3">
          <input type="hidden" name="conversationId" value={active.id} />
          <input
            name="body"
            required
            autoComplete="off"
            placeholder="Type a message…"
            className={inputClass}
          />
          <SubmitButton pendingLabel="Sending…" />
        </form>
      )}

      {state.error && (
        <p className="border-t border-red-400/20 px-4 py-2 text-xs text-red-300">
          {state.error}
        </p>
      )}

      {/* New chat dialog */}
      {showNew && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowNew(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0a0c1c] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-4 text-lg font-medium">New conversation</h3>
            {newState.error && (
              <p className="mb-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {newState.error}
              </p>
            )}
            <form action={newAction} className="space-y-3">
              <select name="contact_id" defaultValue="" className={inputClass}>
                <option value="" className="bg-[#0a0c1c]">Anonymous / no contact</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#0a0c1c]">
                    {c.full_name}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNew(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                >
                  Start chat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Small helper removed — useActionState imported directly at top
