"use server";

import { z } from "zod";
import { createClient } from "./supabase/server";

export interface AuthState {
  error?: string;
  success?: boolean;
  needsConfirmation?: boolean;
}

const signUpSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(3, "Full name is required")
    .max(120)
    // Must look like a real full name (at least two words,
    // letters/spaces/hyphens/apostrophes only) — not a username.
    .refine(
      (v) => /^[A-Za-zÀ-ÿ' -]+ [A-Za-zÀ-ÿ' -]+$/.test(v),
      "Please enter your real full name (e.g. Jane Doe), not a username"
    ),
  email: z.string().trim().email("A valid email address is required").max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

const signInSchema = z.object({
  email: z.string().trim().email("A valid email address is required").max(200),
  password: z.string().min(1, "Password is required").max(100),
});

export async function signUp(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If email confirmation is enabled in Supabase, the user is returned
  // without a session — ask them to check their inbox.
  if (data.session) return { success: true };
  return { success: true, needsConfirmation: true };
}

export async function signIn(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Invalid email or password" };
  }

  return { success: true };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();

  // Delete the customer's AI Support Chat conversation when they
  // sign out, so the chat bubble starts fresh on next login.
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const conversationId = cookieStore.get("aurora_chat_conversation")?.value;
  if (conversationId) {
    await supabase.from("messages").delete().eq("conversation_id", conversationId);
    await supabase.from("conversations").delete().eq("id", conversationId);
    cookieStore.delete("aurora_chat_conversation");
  }

  await supabase.auth.signOut();
}

export async function getCurrentUser(): Promise<{
  id: string;
  email?: string;
  fullName?: string;
} | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data?.user) return null;
  return {
    id: data.user.id,
    email: data.user.email,
    fullName:
      (data.user.user_metadata?.full_name as string | undefined) ?? undefined,
  };
}

// ---- AuroraCRM (internal staff) auth ----
// Only emails in ADMIN_EMAILS may sign in to the CRM. Add your
// staff accounts to this list (or move it to an env var).

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export interface CrmAuthState {
  error?: string;
  success?: boolean;
}

export async function crmSignIn(
  _prev: CrmAuthState,
  formData: FormData
): Promise<CrmAuthState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const email = parsed.data.email.toLowerCase();

  if (ADMIN_EMAILS.length > 0 && !ADMIN_EMAILS.includes(email)) {
    return {
      error: "This account does not have CRM access. Use the Aurora customer site.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) return { error: "Invalid email or password" };
  return { success: true };
}

export async function crmSignOut(): Promise<void> {
  await signOut();
}
