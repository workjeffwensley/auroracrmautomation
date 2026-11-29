import type { Metadata } from "next";
import AuthForm from "../auth-form";

export const metadata: Metadata = {
  title: "Sign in — Aurora",
  description: "Sign in to your Aurora customer account.",
};

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,#1a1f4d_0%,#0a0c1c_60%)] px-4 py-12">
      <AuthForm mode="login" />
    </div>
  );
}
