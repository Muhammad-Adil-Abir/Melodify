"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, LogOut, Search, Shield, User, X } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce";
import { Menu, MenuItem } from "@/components/ui/misc";
import { cn, initials } from "@/lib/utils";
import type { SessionUser } from "@/types";

type Suggestions = {
  tracks: { id: string; title: string; artistName: string }[];
  artists: { id: string; name: string }[];
  albums: { id: string; title: string }[];
};

export function Topbar({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const debounced = useDebounce(query, 250);

  const { data: suggestions } = useQuery<Suggestions>({
    queryKey: ["suggestions", debounced],
    enabled: debounced.trim().length > 1,
    queryFn: async () => {
      const response = await fetch(`/api/search?mode=suggest&q=${encodeURIComponent(debounced.trim())}`);
      const json = (await response.json()) as { ok?: boolean; data?: Suggestions };
      return json.data ?? { tracks: [], artists: [], albums: [] };
    },
  });

  const hasSuggestions =
    suggestions && (suggestions.tracks.length > 0 || suggestions.artists.length > 0 || suggestions.albums.length > 0);

  async function submitSearch(term: string) {
    const value = term.trim();
    if (!value) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(value)}`);
    void fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: value }),
    }).catch(() => undefined);
  }

  async function signOut() {
    setSigningOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("logout failed");
      toast.success("Signed out");
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 flex items-center gap-3 bg-ink/80 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
      <Link href="/" className="flex items-center gap-2 lg:hidden">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-[#04170c]">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M4 15V9" />
            <path d="M9 18V6" />
            <path d="M14 20V4" />
            <path d="M19 16V8" />
          </svg>
        </span>
        <span className="text-base font-extrabold tracking-tight">Melodify</span>
      </Link>

      <div className="relative ml-auto hidden w-full max-w-md md:block lg:ml-0">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submitSearch(query);
          }}
        >
          <label className="sr-only" htmlFor="global-search">
            Search Melodify
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
          <input
            id="global-search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder="What do you want to listen to?"
            className="h-11 w-full rounded-full border border-line bg-surface-2 pl-10 pr-10 text-sm text-white placeholder:text-muted-2 focus:border-brand/60 focus:outline-none"
            autoComplete="off"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </form>

        {open && query.trim().length > 1 ? (
          <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-line bg-[#141821] p-2 shadow-2xl">
            {!hasSuggestions ? (
              <p className="px-3 py-4 text-sm text-muted">No suggestions for “{query.trim()}”. Press Enter to search.</p>
            ) : (
              <div className="space-y-2">
                {suggestions!.tracks.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    onMouseDown={() => void submitSearch(track.title)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-white/90 hover:bg-white/8"
                  >
                    <Search className="h-3.5 w-3.5 text-muted-2" />
                    <span className="truncate">{track.title}</span>
                    <span className="truncate text-xs text-muted">· {track.artistName}</span>
                  </button>
                ))}
                {suggestions!.artists.map((artist) => (
                  <Link
                    key={artist.id}
                    href={`/artist/${artist.id}`}
                    onMouseDown={() => setOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/90 hover:bg-white/8"
                  >
                    <User className="h-3.5 w-3.5 text-muted-2" />
                    {artist.name}
                    <span className="ml-auto text-[11px] text-muted-2">Artist</span>
                  </Link>
                ))}
                {suggestions!.albums.map((album) => (
                  <Link
                    key={album.id}
                    href={`/album/${album.id}`}
                    onMouseDown={() => setOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/90 hover:bg-white/8"
                  >
                    <ChevronRight className="h-3.5 w-3.5 text-muted-2" />
                    {album.title}
                    <span className="ml-auto text-[11px] text-muted-2">Album</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/search"
          aria-label="Search"
          className="grid h-10 w-10 place-items-center rounded-full bg-surface-2 text-muted transition-colors hover:text-white md:hidden"
        >
          <Search className="h-4 w-4" />
        </Link>

        <Menu
          align="right"
          trigger={
            <button
              type="button"
              className="flex items-center gap-2 rounded-full border border-line bg-surface-2 p-1 pr-3 text-sm text-white transition-colors hover:border-white/25"
              aria-label="Account menu"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand to-emerald-700 text-xs font-bold text-[#04170c]">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  initials(user.displayName)
                )}
              </span>
              <span className="hidden max-w-[120px] truncate text-sm font-medium sm:block">{user.displayName}</span>
            </button>
          }
        >
          {(close) => (
            <>
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold text-white">{user.displayName}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
              <div className="my-1 h-px bg-line" />
              <MenuItem href="/library" onClick={close}>
                <User className="h-4 w-4" /> Your library
              </MenuItem>
              {user.role === "admin" ? (
                <MenuItem href="/admin" onClick={close}>
                  <Shield className="h-4 w-4" /> Admin dashboard
                </MenuItem>
              ) : null}
              <MenuItem onClick={() => void signOut()}>
                <LogOut className="h-4 w-4" /> {signingOut ? "Signing out…" : "Sign out"}
              </MenuItem>
            </>
          )}
        </Menu>
      </div>
    </header>
  );
}

export function VerificationBanner({ emailVerified }: { emailVerified: boolean }) {
  const [link, setLink] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (emailVerified || dismissed) return null;

  async function resend() {
    setPending(true);
    try {
      const response = await fetch("/api/auth/resend-verification", { method: "POST" });
      const json = (await response.json()) as { ok?: boolean; data?: { url?: string; sent?: boolean }; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not resend the verification email.");
        return;
      }
      if (json.data?.url) setLink(json.data.url);
      else toast.success("Verification email sent. Check your inbox.");
    } catch {
      toast.error("Could not resend the verification email.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={cn("mx-4 mt-3 rounded-xl border border-brand/25 bg-brand/10 px-4 py-3 text-sm text-white sm:mx-6 lg:mx-8")}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-semibold">Verify your email address.</span>
        <span className="text-muted">Your account is active, but verification keeps it recoverable.</span>
        <button
          type="button"
          onClick={() => void resend()}
          disabled={pending}
          className="rounded-full bg-brand px-3 py-1 text-xs font-bold text-[#04170c] disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send verification link"}
        </button>
        <button type="button" onClick={() => setDismissed(true)} className="ml-auto text-xs text-muted hover:text-white">
          Dismiss
        </button>
      </div>
      {link ? (
        <p className="mt-2 break-all text-xs text-muted">
          Email delivery isn&apos;t configured in this environment, so here is your single-use link:{" "}
          <Link href={link.replace(/^https?:\/\/[^/]+/, "")} className="font-medium text-brand hover:underline">
            {link}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
