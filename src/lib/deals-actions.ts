"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "./supabase/server";
import { DEAL_STAGES } from "./deal-types";
import { allowWrite, PREVIEW_BLOCKED_MESSAGE } from "./preview";

export interface ActionState {
  error?: string;
  success?: boolean;
}

const createDealSchema = z.object({
  title: z.string().min(1, "Title is required").max(160),
  amount: z.coerce.number().min(0, "Amount must be positive"),
  stage: z.enum(DEAL_STAGES as [string, ...string[]]),
  lead_id: z.string().max(64).or(z.literal("")),
});

export async function createDeal(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  if (!allowWrite()) return { error: PREVIEW_BLOCKED_MESSAGE };
  const parsed = createDealSchema.safeParse({
    title: formData.get("title"),
    amount: formData.get("amount"),
    stage: formData.get("stage") ?? "prospecting",
    lead_id: formData.get("lead_id") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("deals").insert({
    title: parsed.data.title,
    amount: parsed.data.amount,
    stage: parsed.data.stage,
    lead_id: parsed.data.lead_id || null,
  });

  if (error) return { error: `Failed to create deal: ${error.message}` };

  revalidatePath("/deals");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateDealStage(formData: FormData): Promise<void> {
  if (!allowWrite()) return;
  const dealId = String(formData.get("dealId") ?? "");
  const stage = String(formData.get("stage") ?? "");

  if (!dealId || !(DEAL_STAGES as string[]).includes(stage)) return;

  const supabase = await createClient();
  await supabase.from("deals").update({ stage }).eq("id", dealId);

  revalidatePath("/deals");
  revalidatePath("/dashboard");
}
