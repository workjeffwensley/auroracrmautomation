"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Bot, Send, User, ArrowUpCircle, X, Mail, MessageCircle } from "lucide-react";
import InquiryForm from "./inquiry/inquiry-form";
import { isPreviewMode, PREVIEW_BLOCKED_MESSAGE } from "../../../src/lib/preview";
import {
  getVisitorMessages,
  getChatCustomer,
  sendPublicChatMessage,
  type PublicChatState,
  type PublicMessage,
} from "../../../src/lib/public-chat-actions";

const QUICK_REPLIES = [
  "I can't log in to my account",
  "I have a billing question",
  "I'm hitting API rate limits",
  "Talk to a human agent",
];

function ChatSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Send message"
      className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 p-2 text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      <Send className="h-4 w-4" />
    </button>
  );
}

/* ---------------- Support chat bubble (bottom-right) ---------------- */

export function SupportBubble() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<PublicMessage[] | null>(null);
  const [convStatus, setConvStatus] = useState<string>("active");
  const [isTyping, setIsTyping] = useState(false);
  const [unread, setUnread] = useState(true);
  const [input, setInput] = useState("");
  const [customer, setCustomer] = useState<{
    fullName: string | null;
    email: string | null;
    hasInquiry: boolean;
  } | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const firstOpen = useRef(true);
  const statusRef = useRef<string>("active");
  const tempIdRef = useRef(0);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages?.length, isTyping, open]);

  // The conversation is fetched only when the customer opens the chat
  // or sends a message — no background polling.
  const applyFetch = (res: { messages: PublicMessage[]; status: string } | { error: string }) => {
    if (!("messages" in res)) return;
    // Never downgrade from escalated — a fetch that raced with the
    // status update can come back stale ("active") and would otherwise
    // wipe the "talking to a live agent" banner.
    const status =
      statusRef.current === "escalated" && res.status !== "escalated"
        ? "escalated"
        : res.status;
    if (statusRef.current !== "escalated" && status === "escalated") {
      setUnread(true); // agent just picked up the chat — light the badge
    }
    statusRef.current = status;
    setMessages(res.messages);
    setConvStatus(status);
  };

  // Load conversation history the first time the bubble is opened
  useEffect(() => {
    if (!open || !firstOpen.current) return;
    firstOpen.current = false;
    getChatCustomer().then(setCustomer);
    getVisitorMessages().then(applyFetch);
  }, [open]);

  const [state, formAction] = useActionState<PublicChatState, FormData>(
    async (prev, formData) => {
      const body = String(formData.get("body") ?? "").trim();
      if (!body) return prev;

      // No Date.now()/new Date() here — unstable values break
      // Next.js prerendering. The server returns the real timestamp
      // with the follow-up fetch, so the optimistic row only needs a
      // stable key.
      tempIdRef.current += 1;
      const tempId = `temp-${tempIdRef.current}`;
      setMessages((m) => [
        ...(m ?? []),
        {
          id: tempId,
          role: "customer",
          body,
          created_at: "",
        },
      ]);
      setInput("");
      setIsTyping(true);

      const result = await sendPublicChatMessage(prev, formData);
      if (result.success) {
        // Apply the status returned by the server first — this flips the
        // "talking to a live agent" banner on immediately when the
        // message (e.g. 'human') triggers the escalation.
        if (result.status) {
          if (
            statusRef.current !== "escalated" &&
            result.status === "escalated"
          ) {
            setUnread(true); // light the bubble badge
          }
          statusRef.current = result.status;
          setConvStatus(result.status);
        }
        // Then pull the full conversation (agent greeting, AI reply…)
        getVisitorMessages().then(applyFetch);
      }
      setIsTyping(false);
      return result;
    },
    {}
  );

  return (
    <>
      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-[60] flex h-[520px] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0a0c1c] shadow-2xl shadow-black/60">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-teal-400">
                <Bot className="h-4.5 w-4.5 text-white" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0a0c1c] bg-emerald-400" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Aurora AI Support</h2>
                <p className="text-[11px] text-white/40">
                  {convStatus === "escalated"
                    ? "You're chatting with the Aurora support team 👋"
                    : convStatus === "escalated"
                      ? "Connecting you with the Aurora support team 👋"
                      : convStatus === "closed"
                        ? "Chat closed — say hi to start a new one"
                        : customer?.fullName
                          ? `${customer.fullName} — online, replies instantly`
                          : "Online — replies instantly"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="rounded-lg p-1.5 text-white/40 transition-colors hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Not signed in or no inquiry yet — chat is locked */}
          {customer === null || !customer.hasInquiry ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-teal-400">
                <Bot className="h-6 w-6 text-white" />
              </div>
              {isPreviewMode() ? (
                <>
                  <p className="text-sm text-white/70">
                    The AI Support Chat is shown here in the live product.
                  </p>
                  <p className="text-xs text-white/40">
                    {PREVIEW_BLOCKED_MESSAGE}
                  </p>
                </>
              ) : customer === null ? (
                <>
                  <p className="text-sm text-white/70">
                    The AI Support Chat is available to signed-in customers only.
                  </p>
                  <p className="text-xs text-white/40">
                    Sign in so our team can identify you when you ask for a human
                    agent.
                  </p>
                  <Link
                    href="/aurora/login"
                    className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-5 py-2 text-sm font-medium text-white hover:opacity-90"
                  >
                    Sign in to chat
                  </Link>
                </>
              ) : (
                <>
                  <p className="text-sm text-white/70">
                    The AI Support Chat opens after you submit an inquiry.
                  </p>
                  <p className="text-xs text-white/40">
                    Tell us about your needs first — then chat with us here any
                    time.
                  </p>
                  <button
                    onClick={() => setOpen(false)}
                    className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-5 py-2 text-sm font-medium text-white hover:opacity-90"
                  >
                    Got it
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
          {/* Live agent banners */}
          {convStatus === "escalated" && (
            <div
              role="status"
              aria-live="polite"
              className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span>
                You are talking to a <strong className="font-semibold">live agent</strong> right now — the AI assistant is off until they finish helping you.
              </span>
              <span className="relative ml-auto flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
              </span>
            </div>
          )}
          {convStatus === "escalated" && (
            <div
              role="status"
              aria-live="polite"
              className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span>
                A live agent has joined — you&apos;re talking to the Aurora support team right now. The AI assistant is off until they close this chat.
              </span>
              <span className="relative ml-auto flex h-2 w-2 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
              </span>
            </div>
          )}
          {convStatus === "closed" && (
            <div
              role="status"
              aria-live="polite"
              className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/60"
            >
              <Bot className="h-3.5 w-3.5 shrink-0" />
              <span>
                The live agent ended this chat — the AI assistant is back on. Send a new message to continue.
              </span>
            </div>
          )}
          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages === null ? (
              <p className="py-10 text-center text-sm text-white/40">Loading chat…</p>
            ) : messages.length === 0 ? (
              <p className="py-10 text-center text-sm text-white/40">
                Say hello 👋 — ask us anything!
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-2 ${
                    m.role === "customer" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role !== "customer" && (
                    <div className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${m.role === "agent" ? "bg-amber-500/80" : "bg-gradient-to-br from-violet-500 to-teal-400"}`}>
                      {m.role === "agent" ? <User className="h-3.5 w-3.5 text-white" /> : <Bot className="h-3.5 w-3.5 text-white" />}
                    </div>
                  )}
                  <div
                    className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                      m.role === "customer"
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

            {isTyping && (
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-teal-400">
                  <Bot className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="rounded-2xl bg-white/[0.06] px-4 py-2.5">
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/60 [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/60 [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/60 [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick replies */}
          <div className="flex gap-2 overflow-x-auto border-t border-white/10 px-3 py-2">
            {QUICK_REPLIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setInput(q)}
                className="shrink-0 rounded-full border border-white/10 px-3 py-1 text-[11px] text-white/60 transition-colors hover:border-teal-400/40 hover:text-teal-300"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            action={formAction}
            className="flex items-center gap-2 border-t border-white/10 px-3 py-3"
          >
            <input
              name="body"
              required
              autoComplete="off"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={convStatus === "escalated" ? "Message the live agent…" : "Type your message…"}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none"
            />
            <ChatSubmitButton />
          </form>

          {state.error && (
            <p className="border-t border-red-400/20 px-4 py-2 text-xs text-red-300">
              {state.error}
            </p>
          )}
            </>
          )}
        </div>
      )}

      {/* Bubble button */}
      <button
        onClick={() => {
          setOpen((o) => !o);
          setUnread(false);
        }}
        aria-label={
          open
            ? "Close support chat"
            : convStatus === "escalated"
              ? "Open support chat — a live agent is waiting"
              : "Open support chat"
        }
        className="fixed bottom-6 right-6 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-teal-500 text-white shadow-lg shadow-violet-900/40 transition-transform hover:scale-105"
      >
        {open ? (
          <X className="h-6 w-6" />
        ) : (
          <>
            <MessageCircle className="h-6 w-6" />
            {convStatus === "escalated" && (
              <span
                role="status"
                aria-live="polite"
                className="absolute -right-0.5 -top-0.5 flex h-5 w-5 animate-pulse items-center justify-center rounded-full border-2 border-[#0a0c1c] bg-amber-400 text-[10px] font-bold text-black"
              >
                <User className="h-3 w-3" />
              </span>
            )}
            {unread && convStatus !== "escalated" && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold">
                1
              </span>
            )}
          </>
        )}
      </button>
    </>
  );
}

/* ---------------- Inquiry modal (center button) ---------------- */

function InquiryModal({
  onClose,
}: {
  onClose: () => void;
}) {
  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0a0c1c] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-medium text-white">Submit an inquiry</h3>
            <p className="mt-1 text-xs text-white/50">
              Tell us about your needs — our team will reach out shortly.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close form"
            className="rounded-lg p-1.5 text-white/40 transition-colors hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <InquiryForm />
      </div>
    </div>
  );
}

export function InquiryLauncher() {
  const [open, setOpen] = useState(false);
  const preview = isPreviewMode();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={preview}
        title={preview ? PREVIEW_BLOCKED_MESSAGE : undefined}
        className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-teal-500 px-6 py-3 font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Mail className="h-5 w-5" />
        Submit an inquiry
      </button>
      {preview && (
        <p className="mt-2 max-w-xs text-center text-xs text-white/40">
          {PREVIEW_BLOCKED_MESSAGE}
        </p>
      )}
      {open && !preview && <InquiryModal onClose={() => setOpen(false)} />}
    </>
  );
}

export function EscalationHint() {
  return (
    <span className="flex items-center gap-1.5 text-xs text-white/40">
      <ArrowUpCircle className="h-3.5 w-3.5" />
      Ask for a &quot;human&quot; any time to reach a live agent
    </span>
  );
}
