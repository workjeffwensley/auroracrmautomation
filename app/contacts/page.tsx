import { getContactDetail, getContacts } from "../../src/lib/contacts-data";
import ContactsView from "./contacts-view";

// This page reads cookies and queries Supabase per request.
export const instant = false;

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ contact?: string }>;
}) {
  const [{ contact: selectedId }, contacts] = await Promise.all([
    searchParams,
    getContacts(),
  ]);

  const detail = selectedId ? await getContactDetail(selectedId) : null;

  return (
    <div className="min-h-screen flex-1 px-6 py-10 sm:px-10">
      <div className="aurora-bg">
        <span className="aurora-blue-blob" />
      </div>

      <header className="mb-10">
        <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-violet-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
          Contacts
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Your customer directory — profiles, history, and segmentation.
        </p>
      </header>

      <ContactsView contacts={contacts} detail={detail} selectedId={selectedId ?? null} />
    </div>
  );
}
