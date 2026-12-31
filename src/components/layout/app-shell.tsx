"use client";

import { useState, type ReactNode } from "react";
import { PlayerBar } from "@/components/player/player-bar";
import { QueuePanel } from "@/components/player/queue-panel";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar, VerificationBanner } from "@/components/layout/topbar";
import type { SessionUser } from "@/types";

export function AppShell({
  user,
  playlists,
  children,
}: {
  user: SessionUser;
  playlists: { id: string; title: string; isPublic: boolean }[];
  children: ReactNode;
}) {
  const [queueOpen, setQueueOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-ink">
      <Sidebar playlists={playlists} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar user={user} />
        <VerificationBanner emailVerified={user.emailVerified} />
        <main className="flex-1 px-4 pb-44 pt-4 sm:px-6 lg:px-8 lg:pb-36">{children}</main>
      </div>

      <QueuePanel open={queueOpen} onClose={() => setQueueOpen(false)} />

      <MobileNav />
      <PlayerBar onToggleQueue={() => setQueueOpen((value) => !value)} queueOpen={queueOpen} />
    </div>
  );
}
