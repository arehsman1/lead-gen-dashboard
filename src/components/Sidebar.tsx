"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  Users,
  Mail,
  Activity,
  Settings,
  Menu,
  X,
  ListChecks,
  Shield,
  LogOut,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/leads/search", label: "Lead Search", icon: Search },
  { href: "/leads", label: "Lead History", icon: Users },
  { href: "/jobs", label: "Jobs", icon: ListChecks },
  { href: "/proxies", label: "Proxies", icon: Shield },
  { href: "/email-history", label: "Email History", icon: Mail },
  { href: "/activity", label: "Activity Log", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
];

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <Image src="/logo.png" alt="CalebReview" width={32} height={32} className="rounded-md" priority />
      <div>
        <p className="text-sm font-semibold tracking-tight">CALEBREVIEW</p>
        <p className="text-[11px] uppercase tracking-widest text-white/40">Lead Gen</p>
      </div>
    </div>
  );
}

function NavLinks({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-0.5 px-3">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              active
                ? "bg-white/10 text-white"
                : "text-white/60 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon
              size={17}
              strokeWidth={2}
              className={active ? "text-sky" : "text-white/40 group-hover:text-white/70"}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function SignOutButton() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createSupabaseBrowserClient();
    // Only signs out this device's session — a "local" scope, the
    // default. Each device keeps its own independent session, so this
    // never touches whatever other devices you're logged in on.
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleSignOut}
      disabled={signingOut}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
    >
      <LogOut size={17} strokeWidth={2} className="text-white/40" />
      {signingOut ? "Signing out…" : "Sign out"}
    </button>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Lock background scroll while the drawer is open. Closing on navigation
  // is handled directly by each link's onClick (onNavigate) rather than an
  // effect keyed on pathname, since setting state synchronously in
  // response to a prop change like that is redundant here and triggers
  // React's cascading-render lint rule for no real benefit.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Desktop sidebar — unchanged */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy text-white md:flex">
        <div className="px-6 py-6">
          <Brand />
        </div>
        <NavLinks pathname={pathname} />
        <div className="border-t border-white/10 px-3 py-3">
          <SignOutButton />
        </div>
      </aside>

      {/* Mobile top bar with menu toggle — this is the only way to reach
          any other page on a phone, since the sidebar above is hidden
          below the md breakpoint with nothing replacing it otherwise. */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between bg-navy px-4 py-3 text-white md:hidden">
        <div className="flex items-center gap-2">
          <Image src="/logo.png" alt="CalebReview" width={26} height={26} className="rounded-md" />
          <p className="text-sm font-semibold tracking-tight">CALEBREVIEW</p>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
        >
          <Menu size={22} />
        </button>
      </div>

      {/* Mobile drawer + backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy text-white shadow-xl">
            <div className="flex items-center justify-between px-4 py-4">
              <Brand />
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-md p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <NavLinks pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            <div className="border-t border-white/10 px-3 py-3">
              <SignOutButton />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
