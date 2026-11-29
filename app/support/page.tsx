import { getTickets, getConversations, getMessages } from "../../src/lib/support-data";
import { createClient } from "../../src/lib/supabase/server";
import Chatbot from "./chatbot";
import TicketsBoard from "./tickets-board";

// This page reads cookies and queries Supabase per request.
export const instant = false;

export default async function SupportPage() {
  const supabase = await createClient();

  // Fetch contacts client options (id + name) for pickers
  const { data: contactRows } = await supabase
    .from("contacts")
    .select("id, full_name")
    .order("full_name", { ascending: true })
    .limit(200);

  const contacts = (contactRows ?? []) as { id: string; full_name: string }[];

  const [tickets, conversations] = await Promise.all([
    getTickets(),
    getConversations(),
  ]);

  // Load the messages of the most recent conversation for the chat view
  const activeConversationId = conversations[0]?.id ?? null;
  const messages = activeConversationId
    ? await getMessages(activeConversationId)
    : [];

  const escalatedCount = tickets.filter((t) => t.status === "escalated").length;
  const openCount = tickets.filter((t) => t.status === "open").length;
  const resolvedCount = tickets.filter((t) => t.status === "resolved").length;

  const stats = [
    { label: "Open tickets", value: String(openCount), sub: "Awaiting action" },
    { label: "Escalated", value: String(escalatedCount), sub: "With human agents" },
    { label: "Resolved", value: String(resolvedCount), sub: `${tickets.length} total tickets` },
    {
      label: "AI conversations",
      value: String(conversations.length),
      sub: `${conversations.filter((c) => c.status === "escalated").length} escalated to human`,
    },
  ];

  return (
    <div className="min-h-screen flex-1 px-6 py-10 sm:px-10">
      <div className="aurora-bg">
        <span className="aurora-blue-blob" />
      </div>

      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-violet-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
          AI Support
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Chatbot, customer conversations, tickets, and human escalation.
        </p>
      </header>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-5">
            <p className="text-xs uppercase tracking-wide text-white/40">
              {stat.label}
            </p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {stat.value}
            </p>
            <p className="mt-1 text-xs text-white/40">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="mb-8">
        <Chatbot
          conversations={conversations}
          contacts={contacts}
          activeConversationId={activeConversationId}
          messages={messages}
        />
      </div>

      <TicketsBoard tickets={tickets} contacts={contacts} />
    </div>
  );
}
