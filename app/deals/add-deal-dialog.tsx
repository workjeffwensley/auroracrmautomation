"use client";

import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { createDeal, type ActionState } from "../../src/lib/deals-actions";
import { DEAL_STAGES, STAGE_LABELS } from "../../src/lib/deal-types";
import { X } from "lucide-react";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "Creating…" : "Create deal"}
    </button>
  );
}

export default function AddDealDialog({
  leads,
}: {
  leads: { id: string; name: string }[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [state, formAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await createDeal(prev, formData);
      if (result.success) {
        formRef.current?.reset();
        dialogRef.current?.close();
      }
      return result;
    },
    {}
  );

  return (
    <>
      <button
        onClick={() => dialogRef.current?.showModal()}
        className="rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        + New deal
      </button>

      <dialog
        ref={dialogRef}
        className="fixed inset-0 m-auto h-fit w-full max-w-lg rounded-2xl border border-white/10 bg-[#0a0c1c] p-0 backdrop:bg-black/60"
      >
        <div className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-medium">New deal</h2>
            <button
              onClick={() => dialogRef.current?.close()}
              className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {state.error && (
            <p className="mb-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {state.error}
            </p>
          )}

          <form ref={formRef} action={formAction} className="space-y-3">
            <input
              name="title"
              required
              placeholder="Deal title *"
              className={inputClass}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                name="amount"
                type="number"
                step="0.01"
                min="0"
                required
                placeholder="Amount (USD) *"
                className={inputClass}
              />
              <select name="stage" defaultValue="prospecting" className={inputClass}>
                {DEAL_STAGES.map((s) => (
                  <option key={s} value={s} className="bg-[#0a0c1c]">
                    {STAGE_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <select name="lead_id" defaultValue="" className={inputClass}>
              <option value="" className="bg-[#0a0c1c]">
                No linked lead (optional)
              </option>
              {leads.map((lead) => (
                <option key={lead.id} value={lead.id} className="bg-[#0a0c1c]">
                  {lead.name}
                </option>
              ))}
            </select>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
              >
                Cancel
              </button>
              <SubmitButton />
            </div>
          </form>
        </div>
      </dialog>
    </>
  );
}
