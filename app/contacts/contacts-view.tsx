"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Contact, ContactDetail } from "../../src/lib/contact-types";
import {
  SEGMENT_LABELS,
  segmentContact,
  type Segment,
} from "../../src/lib/contact-types";
import ContactsTable from "./contacts-table";
import ContactProfile from "./contact-profile";

function SegmentationBar({ contacts }: { contacts: (Contact & { segment?: Segment })[] }) {
  const counts = useMemo(() => {
    const map = new Map<Segment, number>();
    for (const c of contacts) {
      // Segments are pre-computed on the server (see app/contacts/page.tsx);
      // the fallback keeps this working if the page hasn't been updated.
      const s = c.segment ?? segmentContact(c);
      map.set(s, (map.get(s) ?? 0) + 1);
    }
    return map;
  }, [contacts]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {(Object.keys(SEGMENT_LABELS) as Segment[]).map((s) => (
        <div key={s} className="card p-4 text-center">
          <p className="text-2xl font-semibold">{counts.get(s) ?? 0}</p>
          <p className="text-xs text-white/40">{SEGMENT_LABELS[s]}</p>
        </div>
      ))}
    </div>
  );
}

export default function ContactsView({
  contacts,
  detail,
  selectedId,
}: {
  contacts: Contact[];
  detail: ContactDetail | null;
  selectedId: string | null;
}) {
  const router = useRouter();

  function handleSelect(id: string) {
    router.push(id === selectedId ? "/contacts" : `/contacts?contact=${id}`);
  }

  return (
    <div className="space-y-6">
      <SegmentationBar contacts={contacts} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ContactsTable
            contacts={contacts}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        </div>

        <div>
          {detail ? (
            <ContactProfile contact={detail} />
          ) : (
            <div className="card flex h-full items-center justify-center p-6 text-sm text-white/40">
              Select a contact to view their profile.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
