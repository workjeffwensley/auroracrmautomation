import { Eye } from "lucide-react";

/**
 * Sticky notice shown in preview mode so nobody mistakes the showcase
 * for a working account (or tries to save something).
 */
export default function PreviewBanner() {
  return (
    <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-violet-400/25 bg-gradient-to-r from-violet-600/20 via-teal-500/15 to-sky-500/15 px-4 py-2 text-xs text-white/80 backdrop-blur">
      <Eye className="h-3.5 w-3.5 shrink-0 text-teal-300" />
      <span>
        <strong className="font-semibold text-white">Preview mode</strong> — this
        is a read-only demo of AuroraCRM. Every screen is filled with sample
        data, and editing is disabled.
      </span>
      <span className="ml-auto hidden shrink-0 rounded-full border border-teal-400/30 bg-teal-500/10 px-2.5 py-0.5 text-[10px] text-teal-300 sm:inline">
        Demo
      </span>
    </div>
  );
}
