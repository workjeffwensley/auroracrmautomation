import { getTemplates, getContacts, getEmailLogs, getFollowUps } from "../../src/lib/emails-data";
import { getEmailDeliveryConfig } from "../../src/lib/email-send";
import EmailPanel from "./email-panel";
import EmailHistory from "./email-history";
import EmailAutomationTools from "./email-tools";

// This page reads cookies and queries Supabase per request.
export const instant = false;

export default async function EmailsPage() {
  const [templates, contacts, logs, followUps] = await Promise.all([
    getTemplates(),
    getContacts(),
    getEmailLogs(),
    getFollowUps(),
  ]);

  const sent = logs.filter((l) => l.status === "sent").length;
  const opened = logs.filter((l) => l.status === "opened").length;
  const failed = logs.filter((l) => l.status === "failed").length;
  const queued = logs.filter((l) => l.status === "queued").length;
  const openRate =
    sent > 0 ? Math.round((opened / sent) * 100) : 0;

  const delivery = getEmailDeliveryConfig();

  const stats = [
    { label: "Emails sent", value: String(sent), sub: `${logs.length} total logged` },
    { label: "Opened", value: String(opened), sub: `${openRate}% open rate` },
    { label: "Queued", value: String(queued), sub: "Not delivered yet" },
    { label: "Failed", value: String(failed), sub: "Delivery issues" },
    {
      label: "Follow-ups pending",
      value: String(followUps.filter((f) => f.status === "pending").length),
      sub: `${templates.length} templates available`,
    },
  ];

  return (
    <div className="min-h-screen flex-1 px-6 py-10 sm:px-10">
      <div className="aurora-bg">
        <span className="aurora-blue-blob" />
      </div>

      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-violet-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
          Email Center
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Templates, composing, follow-ups, and delivery logs.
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
        <EmailAutomationTools delivery={delivery} queuedCount={queued} />
      </div>

      <div className="mb-8">
        <EmailPanel templates={templates} contacts={contacts} />
      </div>

      <EmailHistory logs={logs} followUps={followUps} />
    </div>
  );
}
