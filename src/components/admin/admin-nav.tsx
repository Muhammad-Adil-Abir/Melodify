"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Disc3, LayoutDashboard, LogOut, Music2, UploadCloud, Users, UserSquare2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types";

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/tracks", label: "Tracks", icon: Music2 },
  { href: "/admin/albums", label: "Albums", icon: Disc3 },
  { href: "/admin/artists", label: "Artists", icon: UserSquare2 },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/uploads", label: "Upload Center", icon: UploadCloud },
];

export function AdminNav({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out.");
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[#0a0c11]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/admin" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[#04170c]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M4 15V9" />
              <path d="M9 18V6" />
              <path d="M14 20V4" />
              <path d="M19 16V8" />
            </svg>
          </span>
          <span className="text-base font-extrabold tracking-tight">
            Melodify <span className="text-brand">Admin</span>
          </span>
        </Link>

        <nav aria-label="Admin sections" className="order-3 -mx-1 w-full overflow-x-auto px-1 lg:order-none lg:mx-0 lg:w-auto lg:flex-1">
          <ul className="flex items-center gap-1">
            {LINKS.map((link) => {
              const active = link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                      active ? "bg-brand/15 text-brand" : "text-muted hover:bg-white/6 hover:text-white",
                    )}
                  >
                    <link.icon className="h-4 w-4" />
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/"
            className="hidden items-center gap-2 rounded-full border border-line px-3.5 py-2 text-sm text-muted transition-colors hover:border-white/25 hover:text-white sm:flex"
          >
            <ArrowLeft className="h-4 w-4" /> Back to app
          </Link>
          <span className="hidden text-right text-xs leading-tight sm:block">
            <span className="block font-semibold text-white">{user.displayName}</span>
            <span className="block text-muted-2">{user.email}</span>
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Sign out"
            className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
