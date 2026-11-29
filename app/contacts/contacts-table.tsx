"use client";

import { useMemo, useState } from "react";
import type { Contact } from "../../src/lib/contact-types";
import {
  SEGMENT_LABELS,
  segmentContact,
  segmentStyle,
  type Segment,
} from "../../src/lib/contact-types";
import { Search, ChevronRight } from "lucide-react";

const SEGMENTS = Object.keys(SEGMENT_LABELS) as Segment[];

const inputClass =
  "rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-teal-400/60 focus:outline-none";

function formatMoney(v: number) {
  return v >= 1000
    ? `$${(v / 1000).toFixed(1)}k`
    : `$${v.toLocaleString()}`;
}

export default function ContactsTable({
  contacts,
  onSelect,
  selectedId,
}: {
  contacts: Contact[];
  onSelect: (id: string) => void;
  selectedId: string | null;
}) {
  const [query, setQuery] = useState("");
  const [segmentFilter, setSegmentFilter] = useState<"all" | Segment>("all");

  const withSegments = useMemo(
    () => contacts.map((c) => ({ ...c, segment: segmentContact(c) })),
    [contacts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return withSegments.filter((c) => {
      const matchesSegment =
        segmentFilter === "all" || c.segment === segmentFilter;
      const matchesQuery =
        !q ||
        [c.full_name, c.company_name, c.email]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q));
      return matchesSegment && matchesQuery;
    });
  }, [withSegments, query, segmentFilter]);

  return (
    <div className="card p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, company, email…"
            className={`${inputClass} w-full pl-9`}
          />
        </div>

        <select
          value={segmentFilter}
          onChange={(e) => setSegmentFilter(e.target.value as "all" | Segment)}
          className={inputClass}
        >
          <option value="all" className="bg-[#0a0c1c]">All segments</option>
          {SEGMENTS.map((s) => (
            <option key={s} value={s} className="bg-[#0a0c1c]">
              {SEGMENT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/40">
              <th className="py-3 pr-4 font-medium">Name</th>
              <th className="py-3 pr-4 font-medium">Company</th>
              <th className="py-3 pr-4 font-medium">Email</th>
              <th className="py-3 pr-4 font-medium">Phone</th>
              <th className="py-3 pr-4 font-medium">Leads</th>
              <th className="py-3 pr-4 font-medium">Deal Value</th>
              <th className="py-3 pr-4 font-medium">Segment</th>
              <th className="py-3 pr-4 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-white/40">
                  No contacts found.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => onSelect(c.id)}
                  className={`cursor-pointer border-b border-white/5 transition-colors hover:bg-white/5 ${
                    selectedId === c.id ? "bg-violet-500/10" : ""
                  }`}
                >
                  <td className="py-3 pr-4 font-medium">{c.full_name}</td>
                  <td className="py-3 pr-4 text-white/60">{c.company_name ?? "—"}</td>
                  <td className="py-3 pr-4 text-white/60">{c.email ?? "—"}</td>
                  <td className="py-3 pr-4 text-white/60">{c.phone ?? "—"}</td>
                  <td className="py-3 pr-4 text-white/60">{c.lead_count}</td>
                  <td className="py-3 pr-4 text-white/60">
                    {formatMoney(c.total_deal_amount)}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs ${segmentStyle(c.segment)}`}
                    >
                      {SEGMENT_LABELS[c.segment]}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-white/30">
                    <ChevronRight className="h-4 w-4" />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
