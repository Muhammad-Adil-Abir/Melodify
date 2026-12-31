"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, Library, Plus, Search } from "lucide-react";
import { CoverArt } from "@/components/music/cover-art";
import { cn } from "@/lib/utils";

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="Melodify home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[#04170c] shadow-[0_10px_30px_-10px_rgba(37,224,124,0.9)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M4 15V9" />
          <path d="M9 18V6" />
          <path d="M14 20V4" />
          <path d="M19 16V8" />
        </svg>
      </span>
      <span className="text-lg font-extrabold tracking-tight text-white">
        Melodify<span className="text-brand">.</span>
      </span>
    </Link>
  );
}

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/library", label: "Your Library", icon: Library },
];

export function Sidebar({
  playlists,
  className,
}: {
  playlists: { id: string; title: string; isPublic: boolean }[];
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <aside className={cn("sticky top-0 hidden h-screen w-[260px] shrink-0 flex-col gap-2 p-2 lg:flex", className)}>
      <div className="flex flex-col gap-1 rounded-2xl bg-surface p-4">
        <div className="mb-4 px-2">
          <Logo />
        </div>
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3.5 rounded-xl px-2 py-2.5 text-sm font-semibold transition-colors",
                active ? "bg-white/10 text-white" : "text-muted hover:text-white",
              )}
              aria-current={active ? "page" : undefined}
            >
              <item.icon className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-2xl bg-surface p-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-2">Your playlists</span>
          <Link
            href="/library"
            aria-label="Open your library"
            className="grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </Link>
        </div>

        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
          <Link
            href="/liked"
            className={cn(
              "flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/6",
              pathname === "/liked" && "bg-white/10",
            )}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-brand to-emerald-800 text-[#04170c]">
              <Heart className="h-4 w-4 fill-current" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-white">Liked Songs</span>
              <span className="block truncate text-[11px] text-muted">Your favourites</span>
            </span>
          </Link>

          {playlists.length === 0 ? (
            <p className="px-2 py-3 text-xs leading-relaxed text-muted-2">
              Create your first playlist in{" "}
              <Link href="/library" className="text-brand hover:underline">
                Your Library
              </Link>
              .
            </p>
          ) : (
            playlists.map((playlist) => (
              <Link
                key={playlist.id}
                href={`/playlist/${playlist.id}`}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/6",
                  pathname === `/playlist/${playlist.id}` && "bg-white/10",
                )}
              >
                <CoverArt
                  src={null}
                  alt={playlist.title}
                  seed={playlist.id}
                  label={playlist.title}
                  className="h-10 w-10 shrink-0 rounded-lg text-xs"
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-white">{playlist.title}</span>
                  <span className="block truncate text-[11px] text-muted">{playlist.isPublic ? "Public" : "Private"}</span>
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
