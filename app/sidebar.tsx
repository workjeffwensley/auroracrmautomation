"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Target,
  Handshake,
  Mail,
  LifeBuoy,
  BarChart3,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  LogOut,
} from "lucide-react";
import { crmSignOut } from "../src/lib/auth-actions";
import { isPreviewMode } from "../src/lib/preview";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/leads", label: "Leads", icon: Target, exact: false },
  { href: "/contacts", label: "Contacts", icon: Users, exact: false },
  { href: "/deals", label: "Deals", icon: Handshake, exact: false },
  { href: "/emails", label: "Email Center", icon: Mail, exact: false },
  { href: "/support", label: "AI Support", icon: LifeBuoy, exact: false },
  { href: "/reports", label: "Reports", icon: BarChart3, exact: false },
] as const;

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  const preview = isPreviewMode();

  return (
    <aside
      className={`sticky top-0 z-20 flex h-screen shrink-0 flex-col border-r border-white/10 bg-[#0a0c1c]/80 backdrop-blur-xl transition-[width] duration-200 ${open ? "w-60" : "w-16"
        }`}
    >
      {/* Brand + toggle */}
      <div className="flex items-center gap-2 px-3 py-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-teal-400">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
        {open && (
          <span className="truncate text-lg font-semibold tracking-tight bg-gradient-to-r from-violet-300 to-teal-200 bg-clip-text text-transparent">
            AuroraCRM
          </span>
        )}
        <button
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
          className={`ml-auto rounded-lg p-2 text-white/50 transition-colors hover:bg-white/10 hover:text-white ${open ? "" : "absolute left-1/2 top-16 -translate-x-1/2"
            }`}
        >
          {open ? (
            <PanelLeftClose className="h-4 w-4" />
          ) : (
            <PanelLeftOpen className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Nav */}
      <nav className="mt-4 flex-1 space-y-1 px-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact
            ? pathname === "/"
            : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${active
                  ? "bg-gradient-to-r from-violet-500/25 to-teal-400/15 text-white"
                  : "text-white/60 hover:bg-white/5 hover:text-white"
                }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 ${active ? "text-teal-300" : ""
                  }`}
              />
              {open && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Sign out (hidden in the read-only preview) */}
      {!preview && (
        <form action={crmSignOut} className="px-2 pb-2">
          <button
            type="submit"
            title="Sign out"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-red-300"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {open && <span>Sign out</span>}
          </button>
        </form>
      )}

      {open && (
        <p className="px-4 pb-4 text-[10px] text-white/25">
          AuroraCRM v0.1{preview && " · demo preview"}
        </p>
      )}
    </aside>
  );
}
