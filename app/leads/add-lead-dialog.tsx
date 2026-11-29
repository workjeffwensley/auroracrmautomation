"use client";

import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { createLead, type ActionState } from "../../src/lib/leads-actions";
import { LEAD_STATUSES } from "../../src/lib/lead-types";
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
      {pending ? "Adding…" : "Add lead"}
    </button>
  );
}

export default function AddLeadDialog() {
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [state, formAction] = useActionState<ActionState, FormData>(
    async (prev, formData) => {
      const result = await createLead(prev, formData);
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
        + Add lead
      </button>

      <dialog
        ref={dialogRef}
        className="fixed inset-0 m-auto h-fit w-full max-w-lg rounded-2xl border border-white/10 bg-[#0a0c1c] p-0 backdrop:bg-black/60"
      >
        <div className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-medium">Add lead</h2>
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input name="full_name" required placeholder="Full name *" className={inputClass} />
              <input name="company_name" placeholder="Company" className={inputClass} />
              <input name="email" type="email" placeholder="Email" className={inputClass} />
              <input name="phone" placeholder="Phone" className={inputClass} />
              <input name="source" placeholder="Source (e.g. referral, website)" className={inputClass} />
            </div>
            <select name="status" defaultValue="new" className={inputClass}>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s} className="bg-[#0a0c1c]">
                  {s === "proposal_sent"
                    ? "Proposal Sent"
                    : s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
            <textarea
              name="notes"
              rows={3}
              placeholder="Notes"
              className="hidden"
            />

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
