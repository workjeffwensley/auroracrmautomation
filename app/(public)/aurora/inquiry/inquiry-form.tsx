"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  submitInquiry,
  type InquiryState,
} from "../../../../src/lib/website-actions";

const SOURCES = [
  "Website",
  "Google Search",
  "Social Media",
  "Referral",
  "Advertisement",
  "Event / Trade Show",
  "Other",
];

const TIMELINE_OPTIONS = [
  { value: "immediately", label: "Ready to purchase now" },
  { value: "1_month", label: "Within 1 month" },
  { value: "3_months", label: "Within 3 months" },
  { value: "6_months", label: "Within 6 months" },
  { value: "just_researching", label: "Just researching" },
];

const inputClass =
  "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-gradient-to-r from-violet-600 to-teal-500 px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
    >
      {pending ? "Submitting…" : "Submit inquiry"}
    </button>
  );
}

export default function InquiryForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [willing, setWilling] = useState("yes");
  const [state, formAction] = useActionState<InquiryState, FormData>(
    async (prev, formData) => {
      const result = await submitInquiry(prev, formData);
      if (result.success) formRef.current?.reset();
      return result;
    },
    {}
  );

  if (state.success) {
    return (
      <div className="rounded-2xl border border-teal-400/30 bg-teal-500/10 p-8 text-center">
        <h2 className="text-lg font-medium text-white">Thank you!</h2>
        <p className="mt-2 text-sm text-white/70">
          Your inquiry has been received. Our team will reach out to you at
          the email address you provided.
        </p>
        {typeof state.aiScore === "number" && (
          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-left">
            <div className="flex items-center justify-between">
              <span className="text-sm text-white/70">AI Assessment Score</span>
              <span
                className={`text-2xl font-bold ${
                  state.aiScore >= 70
                    ? "text-emerald-300"
                    : state.aiScore >= 40
                      ? "text-amber-300"
                      : "text-red-300"
                }`}
              >
                {state.aiScore}
                <span className="text-sm font-normal text-white/40">/100</span>
              </span>
            </div>
            {state.aiSummary && (
              <p className="mt-1 text-xs text-white/50">{state.aiSummary}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      {state.error && (
        <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="full_name" className="mb-1 block text-sm text-white/70">
          Full name <span className="text-teal-400">*</span>
        </label>
        <input
          id="full_name"
          name="full_name"
          required
          placeholder="Jane Doe"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="email" className="mb-1 block text-sm text-white/70">
          Email address <span className="text-teal-400">*</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="jane@company.com"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="company_name" className="mb-1 block text-sm text-white/70">
          Company
        </label>
        <input
          id="company_name"
          name="company_name"
          placeholder="Acme Inc."
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="phone" className="mb-1 block text-sm text-white/70">
          Phone number
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          placeholder="+1 555 000 0000"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="source" className="mb-1 block text-sm text-white/70">
          How did you hear about us? <span className="text-teal-400">*</span>
        </label>
        <select id="source" name="source" required defaultValue="" className={inputClass}>
          <option value="" disabled className="bg-[#0a0c1c]">
            Select a source…
          </option>
          {SOURCES.map((s) => (
            <option key={s} value={s} className="bg-[#0a0c1c]">
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* ---- AI Purchase-Intent Assessment ---- */}
      <fieldset className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <legend className="px-1 text-sm font-medium text-white/80">
          AI Assessment <span className="text-teal-400">*</span>
        </legend>
        <p className="mb-3 text-xs text-white/50">
          Tell us about your purchase plans — our AI instantly scores your
          inquiry so our team prioritizes getting back to you.
        </p>
        <div className="space-y-4">
          <div>
            <label htmlFor="willing_to_purchase" className="mb-1 block text-sm text-white/70">
              Are you interested in purchasing? <span className="text-teal-400">*</span>
            </label>
            <select
              id="willing_to_purchase"
              name="willing_to_purchase"
              required
              value={willing}
              onChange={(e) => setWilling(e.target.value)}
              className={inputClass}
            >
              <option value="yes" className="bg-[#0a0c1c]">Yes</option>
              <option value="maybe" className="bg-[#0a0c1c]">Maybe / need more info</option>
              <option value="no" className="bg-[#0a0c1c]">Not yet</option>
            </select>
          </div>

          {willing !== "no" && (
            <>
              <div>
                <label htmlFor="purchase_timeline" className="mb-1 block text-sm text-white/70">
                  When are you looking to buy? <span className="text-teal-400">*</span>
                </label>
                <select
                  id="purchase_timeline"
                  name="purchase_timeline"
                  required
                  defaultValue="1_month"
                  className={inputClass}
                >
                  {TIMELINE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value} className="bg-[#0a0c1c]">
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="budget_range" className="mb-1 block text-sm text-white/70">
                  Estimated budget
                </label>
                <input
                  id="budget_range"
                  name="budget_range"
                  placeholder="e.g. $1,000 – $5,000"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="interest_notes" className="mb-1 block text-sm text-white/70">
                  What are you interested in?
                </label>
                <textarea
                  id="interest_notes"
                  name="interest_notes"
                  rows={3}
                  placeholder="Tell us what product or service you need…"
                  className={inputClass}
                />
              </div>
            </>
          )}
        </div>
      </fieldset>

      <SubmitButton />
    </form>
  );
}
