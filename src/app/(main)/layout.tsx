import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { getUserPlaylists } from "@/services/library";

export default async function MainLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const playlists = await getUserPlaylists(user.id);

  return (
    <AppShell
      user={user}
      playlists={playlists.map((playlist) => ({ id: playlist.id, title: playlist.title, isPublic: playlist.isPublic }))}
    >
      {children}
    </AppShell>
  );
}
