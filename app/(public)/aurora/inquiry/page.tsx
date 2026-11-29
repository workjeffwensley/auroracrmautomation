import type { Metadata } from "next";
import InquiryForm from "./inquiry-form";

export const metadata: Metadata = {
  title: "Contact Us — AuroraCRM",
  description: "Send us an inquiry and our team will get back to you.",
};

export default function InquiryPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,#1a1f4d_0%,#0a0c1c_60%)] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="bg-gradient-to-r from-violet-400 to-teal-300 bg-clip-text text-3xl font-bold text-transparent">
            Get in touch
          </h1>
          <p className="mt-2 text-sm text-white/60">
            Fill out the form below and we&apos;ll create your inquiry right
            away.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-[#0a0c1c]/80 p-6 shadow-2xl">
          <InquiryForm />
        </div>
      </div>
    </div>
  );
}
