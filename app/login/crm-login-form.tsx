"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Sparkles, Bot } from "lucide-react";
import { crmSignIn, type CrmAuthState } from "../../src/lib/auth-actions";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "Signing in…" : "Sign in to AuroraCRM"}
    </button>
  );
}

export default function CrmLoginForm() {
  const router = useRouter();

  const [state, formAction] = useActionState<CrmAuthState, FormData>(
    async (prev, formData) => crmSignIn(prev, formData),
    {}
  );

  useEffect(() => {
    if (state.success) {
      router.push("/dashboard");
      router.refresh();
    }
  }, [state.success, router]);

  return (
    <div className="w-full max-w-md">
      {/* Brand */}
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-teal-400">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="bg-gradient-to-r from-violet-400 to-teal-300 bg-clip-text text-2xl font-bold text-transparent">
            AuroraCRM
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Staff sign-in for leads, deals, contacts and support.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0c1c]/80 p-6 shadow-2xl">
        {state.error && (
          <p className="mb-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {state.error}
          </p>
        )}

        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm text-white/70">
              Work email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm text-white/70">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className={inputClass}
            />
          </div>

          <SubmitButton />
        </form>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-white/30">
          <Bot className="h-3.5 w-3.5" />
          Customer? Use the{" "}
          <Link href="/aurora/login" className="text-teal-300 hover:underline">
            Aurora customer site
          </Link>
        </p>
      </div>
    </div>
  );
}
