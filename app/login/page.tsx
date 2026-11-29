import type { Metadata } from "next";
import CrmLoginForm from "./crm-login-form";

export const metadata: Metadata = {
  title: "Sign in — AuroraCRM",
};

export default function CrmLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,#1a1f4d_0%,#0a0c1c_60%)] px-4 py-12">
      <CrmLoginForm />
    </div>
  );
}
