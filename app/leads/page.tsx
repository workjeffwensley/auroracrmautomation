import { getLeads, getSalesReps } from "../../src/lib/leads-data";
import AddLeadDialog from "./add-lead-dialog";
import LeadsTable from "./leads-table";
import { isPreviewMode } from "../../src/lib/preview";

// This page reads cookies and queries Supabase per request.
export const instant = false;

export default async function LeadsPage() {
  const [leads, reps] = await Promise.all([getLeads(), getSalesReps()]);

  return (
    <div className="min-h-screen flex-1 px-6 py-10 sm:px-10">
      <div className="aurora-bg">
        <span className="aurora-blue-blob" />
      </div>

      <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-violet-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
            Leads
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Track, score, and assign your pipeline.
          </p>
        </div>
        {!isPreviewMode() && <AddLeadDialog />}
      </header>

      <LeadsTable leads={leads} reps={reps} />
    </div>
  );
}
