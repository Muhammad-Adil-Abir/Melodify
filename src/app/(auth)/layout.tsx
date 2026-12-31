import type { ReactNode } from "react";
import Link from "next/link";
import { APP_NAME, APP_TAGLINE } from "@/constants";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/brand/hero.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/30" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-[#04170c]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M4 15V9" />
                <path d="M9 18V6" />
                <path d="M14 20V4" />
                <path d="M19 16V8" />
              </svg>
            </span>
            <span className="text-xl font-extrabold tracking-tight">
              {APP_NAME}
              <span className="text-brand">.</span>
            </span>
          </Link>

          <div className="max-w-md">
            <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight">{APP_TAGLINE}</h2>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Stream an original catalog, build playlists that follow you across devices, follow artists, and keep a
              living history of everything you listen to.
            </p>
            <ul className="mt-8 space-y-2.5 text-sm text-white/85">
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Real streaming playback with queue, shuffle and repeat
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Personal library, playlists and liked songs
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Full admin console for catalog and members
              </li>
            </ul>
          </div>

          <p className="text-xs text-muted-2">
            Demo audio is original, procedurally generated and free to use. No third-party copyrighted music is hosted.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
