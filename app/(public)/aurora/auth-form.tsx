"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Bot } from "lucide-react";
import { signIn, signUp, type AuthState } from "../../../src/lib/auth-actions";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [state, formAction] = useActionState<AuthState, FormData>(
    async (prev, formData) => {
      const result = isRegister
        ? await signUp(prev, formData)
        : await signIn(prev, formData);
      return result;
    },
    {}
  );

  // Redirect to the customer site once authenticated
  useEffect(() => {
    if (state.success && !state.needsConfirmation) {
      router.push("/aurora");
      router.refresh();
    }
  }, [state.success, state.needsConfirmation, router]);

  return (
    <div className="w-full max-w-md">
      {/* Brand */}
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-teal-400">
          <Bot className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="bg-gradient-to-r from-violet-400 to-teal-300 bg-clip-text text-2xl font-bold text-transparent">
            {isRegister ? "Create your Aurora account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-white/50">
            {isRegister
              ? "Sign up to get AI support and submit inquiries faster."
              : "Sign in to your Aurora customer account."}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0a0c1c]/80 p-6 shadow-2xl">
        {state.error && (
          <p className="mb-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {state.error}
          </p>
        )}

        {state.success && state.needsConfirmation ? (
          <div className="rounded-lg border border-teal-400/30 bg-teal-500/10 px-3 py-2 text-sm text-teal-200">
            Account created! Check your email inbox to confirm your address,
            then sign in.
          </div>
        ) : (
          <form action={formAction} className="space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="full_name" className="mb-1 block text-sm text-white/70">
                  Full name
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  required
                  autoComplete="name"
                  placeholder="Jane Doe"
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-1 block text-sm text-white/70">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="jane@company.com"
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
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={isRegister ? "At least 8 characters" : "••••••••"}
                className={inputClass}
              />
            </div>

            <SubmitButton
              label={isRegister ? "Create account" : "Sign in"}
              pendingLabel={isRegister ? "Creating account…" : "Signing in…"}
            />
          </form>
        )}

        <p className="mt-5 text-center text-sm text-white/50">
          {isRegister ? (
            <>
              Already have an account?{" "}
              <Link href="/aurora/login" className="text-teal-300 hover:underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              Don&apos;t have an account?{" "}
              <Link href="/aurora/register" className="text-teal-300 hover:underline">
                Create one
              </Link>
            </>
          )}
        </p>
      </div>

      <p className="mt-6 text-center text-xs text-white/30">
        <Link href="/aurora" className="hover:text-white/60">
          ← Back to Aurora home
        </Link>
      </p>
    </div>
  );
}
