import Link from "next/link";
import { Bot, ShieldCheck, Clock, Sparkles, LogOut, CircleUser } from "lucide-react";
import { InquiryLauncher, SupportBubble, EscalationHint } from "./widgets";
import { getCurrentUser, signOut } from "../../../src/lib/auth-actions";

const features = [
  {
    icon: Bot,
    title: "AI Support Assistant",
    text: "Instant answers about logins, billing, the API, and reports — any time of day.",
  },
  {
    icon: Clock,
    title: "Always Available",
    text: "No waiting in queues. The assistant replies immediately, 24/7.",
  },
  {
    icon: ShieldCheck,
    title: "Real Humans Too",
    text: "Need a person? Just ask in the chat and we'll escalate to a live agent.",
  },
];

// This page reads the auth session (cookies) per request.
export const instant = false;

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <main className="relative flex min-h-screen flex-col bg-[#0a0c1c] text-white">
      {/* Nav */}
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-teal-400">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold tracking-wide">Aurora</span>
        </div>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/aurora/account"
                className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/70 transition-colors hover:bg-white/5 hover:text-white"
              >
                <CircleUser className="h-3.5 w-3.5" />
                {user.fullName ?? user.email}
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  aria-label="Sign out"
                  className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/70 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/aurora/login"
                className="text-sm text-white/50 transition-colors hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/aurora/register"
                className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
              >
                Create account
              </Link>
            </>
          )}
          <Link
            href="/dashboard"
            className="text-sm text-white/30 transition-colors hover:text-white/60"
          >
            CRM →
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-20 text-center">
        <span className="flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-500/10 px-3 py-1 text-xs text-teal-300">
          <Sparkles className="h-3 w-3" />
          AI-powered customer support
        </span>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-5xl">
          We&apos;re here to help —{" "}
          <span className="bg-gradient-to-r from-violet-400 to-teal-300 bg-clip-text text-transparent">
            instantly
          </span>
        </h1>
        <p className="max-w-xl text-white/60">
          Chat with our AI support assistant or send us an inquiry. Either way,
          a real human is never far away.
        </p>

        {/* Center CTA — pops up the inquiry form */}
        <InquiryLauncher />

        <EscalationHint />
      </section>

      {/* Features */}
      <section className="grid gap-4 px-6 pb-16 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="card p-6">
            <f.icon className="mb-3 h-6 w-6 text-teal-300" />
            <h3 className="font-medium">{f.title}</h3>
            <p className="mt-1 text-sm text-white/50">{f.text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-white/10 px-6 py-4 text-center text-xs text-white/30">
        Aurora — Customer Support Portal
      </footer>

      {/* Floating AI support chat (bottom-right bubble) */}
      <SupportBubble />
    </main>
  );
}
