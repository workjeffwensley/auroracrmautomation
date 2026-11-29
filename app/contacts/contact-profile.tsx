"use client";

import type { ContactDetail } from "../../src/lib/contact-types";
import { Mail, Phone, Building2, CalendarDays } from "lucide-react";

function formatMoney(v: number) {
  return `$${v.toLocaleString()}`;
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function ContactProfile({
  contact,
}: {
  contact: ContactDetail;
}) {
  return (
    <div className="card p-6">
      <div className="mb-5 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-teal-400 text-lg font-semibold text-white">
          {contact.full_name
            .split(" ")
            .map((p) => p[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </div>
        <div>
          <h2 className="text-lg font-medium">{contact.full_name}</h2>
          <p className="text-sm text-white/50">{contact.company_name ?? "—"}</p>
        </div>
      </div>

      <div className="mb-5 space-y-2 text-sm">
        <p className="flex items-center gap-2 text-white/70">
          <Mail className="h-4 w-4 text-violet-300" />
          {contact.email ?? "No email"}
        </p>
        <p className="flex items-center gap-2 text-white/70">
          <Phone className="h-4 w-4 text-teal-300" />
          {contact.phone ?? "No phone"}
        </p>
        <p className="flex items-center gap-2 text-white/70">
          <Building2 className="h-4 w-4 text-sky-300" />
          {contact.company_name ?? "No company"}
        </p>
        <p className="flex items-center gap-2 text-white/70">
          <CalendarDays className="h-4 w-4 text-emerald-300" />
          Added {formatDate(contact.created_at)}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg border border-white/10 bg-white/5 p-3">
          <p className="text-lg font-semibold">{contact.lead_count}</p>
          <p className="text-xs text-white/40">Leads</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/5 p-3">
          <p className="text-lg font-semibold">{contact.deal_count}</p>
          <p className="text-xs text-white/40">Deals</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/5 p-3">
          <p className="text-lg font-semibold text-emerald-300">
            {formatMoney(contact.won_deal_amount)}
          </p>
          <p className="text-xs text-white/40">Won</p>
        </div>
      </div>

      <h3 className="mb-3 text-sm font-medium text-white/70">
        Interaction History
      </h3>
      {contact.interactions.length === 0 ? (
        <p className="text-sm text-white/40">No interactions yet.</p>
      ) : (
        <ol className="relative space-y-4 border-l border-white/10 pl-4">
          {contact.interactions.slice(0, 12).map((i) => (
            <li key={i.id}>
              <span
                className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ${
                  i.kind === "deal"
                    ? "bg-emerald-400"
                    : "bg-gradient-to-r from-violet-400 to-teal-300"
                }`}
              />
              <p className="text-sm leading-snug">{i.title}</p>
              <p className="text-xs text-white/40">
                {i.detail} · {formatDate(i.date)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
