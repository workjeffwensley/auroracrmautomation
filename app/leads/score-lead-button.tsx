"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { scoreLeadWithAI, type ScoreResult } from "../../src/lib/lead-scoring";
import { Sparkles } from "lucide-react";

function ScoreButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      title="Score with AI"
      className="flex items-center gap-1 rounded-lg border border-violet-400/30 bg-violet-500/10 px-2 py-1 text-xs text-violet-300 transition-colors hover:bg-violet-500/20 disabled:opacity-50"
    >
      <Sparkles className="h-3 w-3" />
      {pending ? "Scoring…" : "AI score"}
    </button>
  );
}

export default function ScoreLeadButton({
  leadId,
}: {
  leadId: string;
}) {
  const [state, formAction] = useActionState<ScoreResult, FormData>(
    scoreLeadWithAI,
    {}
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-start gap-1">
      <input type="hidden" name="leadId" value={leadId} />
      <ScoreButton />
      {state.error && (
        <span className="text-[10px] text-red-400">{state.error}</span>
      )}
      {state.score !== undefined && (
        <span className="text-[10px] text-teal-300">Saved ✓</span>
      )}
    </form>
  );
}
