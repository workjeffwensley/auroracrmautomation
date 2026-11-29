import Link from "next/link";
import { CircleUser, LogOut, MessageCircle, Mail } from "lucide-react";
import { getCurrentUser } from "../../../../src/lib/auth-actions";
import { SupportBubble } from "../widgets";

// This page reads the auth session (cookies) per request.
export const instant = false;

export default async function AccountPage() {
  const user = await getCurrentUser();

  return (
    <main className="flex min-h-screen flex-col bg-[#0a0c1c] text-white">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <Link href="/aurora" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-teal-400">
            <span className="text-sm font-bold text-white">A</span>
          </div>
          <span className="font-semibold tracking-wide">Aurora</span>
        </Link>
        <form action={async () => {
          "use server";
          const { signOut } = await import("../../../../src/lib/auth-actions");
          await signOut();
        }}>
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </form>
      </header>

      <section className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-teal-400">
          <CircleUser className="h-8 w-8 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">
            {user?.fullName ?? "Welcome"}
          </h1>
          <p className="mt-1 text-sm text-white/50">{user?.email}</p>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="card flex items-center gap-3 p-5 text-left">
            <MessageCircle className="h-5 w-5 text-teal-300" />
            <div>
              <h3 className="text-sm font-medium">AI Support Chat</h3>
              <p className="text-xs text-white/50">
                Open the chat bubble in the bottom-right corner any time.
              </p>
            </div>
          </div>
          <div className="card flex items-center gap-3 p-5 text-left">
            <Mail className="h-5 w-5 text-teal-300" />
            <div>
              <h3 className="text-sm font-medium">Submit an inquiry</h3>
              <p className="text-xs text-white/50">
                Use the &quot;Submit an inquiry&quot; button on the{" "}
                <Link href="/aurora" className="text-teal-300 hover:underline">
                  home page
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-6 py-4 text-center text-xs text-white/30">
        Aurora — Customer Support Portal
      </footer>

      <SupportBubble />
    </main>
  );
}
