"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { CoverArt } from "@/components/music/cover-art";
import { LikeButton } from "@/components/music/like-button";
import { PlayAllButton } from "@/components/music/play-all-button";
import { TrackList } from "@/components/music/track-list";
import { PlaylistSettingsDialog } from "@/components/playlist/playlist-dialogs";
import { Badge } from "@/components/ui/misc";
import { Button } from "@/components/ui/button";
import { formatLongDuration } from "@/lib/utils";
import type { PlaylistDTO, TrackDTO } from "@/types";

export function PlaylistView({
  playlist,
  tracks,
  liked,
  likedIds,
  isOwner,
  totalSeconds,
}: {
  playlist: PlaylistDTO;
  tracks: TrackDTO[];
  liked: boolean;
  likedIds: string[];
  isOwner: boolean;
  totalSeconds: number;
}) {
  const router = useRouter();
  const [settingsOpen, setSettingsOpen] = useState(false);

  async function removeTrack(trackId: string) {
    try {
      const response = await fetch(`/api/playlists/${playlist.id}/tracks`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not remove that track.");
        return;
      }
      toast.success("Removed from playlist");
      router.refresh();
    } catch {
      toast.error("Could not remove that track.");
    }
  }

  async function moveTrack(trackId: string, direction: -1 | 1) {
    const ids = tracks.map((track) => track.id);
    const index = ids.indexOf(trackId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      const response = await fetch(`/api/playlists/${playlist.id}/tracks`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackIds: ids }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not reorder this playlist.");
        return;
      }
      router.refresh();
    } catch {
      toast.error("Could not reorder this playlist.");
    }
  }

  async function share() {
    const url = `${window.location.origin}/playlist/${playlist.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: playlist.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Playlist link copied");
    } catch {
      toast.error("Could not copy the link.");
    }
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 rounded-3xl border border-line bg-gradient-to-b from-surface-3/80 to-surface p-6 sm:flex-row sm:items-end sm:p-8">
        <CoverArt
          src={playlist.coverUrl}
          alt={playlist.title}
          seed={playlist.id}
          label={playlist.title}
          className="h-40 w-40 shrink-0 rounded-2xl shadow-2xl sm:h-52 sm:w-52"
          priority
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-brand">Playlist</p>
            {playlist.isPublic ? <Badge tone="neutral">Public</Badge> : <Badge tone="warning">Private</Badge>}
          </div>
          <h1 className="mt-1 break-words text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {playlist.title}
          </h1>
          {playlist.description ? <p className="mt-3 max-w-2xl text-sm text-muted">{playlist.description}</p> : null}
          <p className="mt-3 text-sm text-muted">
            {playlist.ownerName ?? "Melodify"} · {tracks.length} {tracks.length === 1 ? "song" : "songs"}
            {tracks.length > 0 ? ` · ${formatLongDuration(totalSeconds)}` : ""}
            {typeof playlist.likes === "number" && playlist.likes > 0 ? ` · ${playlist.likes} likes` : ""}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PlayAllButton tracks={tracks} label="Play" />
            <LikeButton
              type="playlist"
              id={playlist.id}
              initialLiked={liked}
              size="md"
              showLabel
              label="Save playlist"
              className="rounded-full"
            />
            <Button variant="outline" size="md" onClick={() => void share()}>
              <Link2 className="h-4 w-4" /> Share
            </Button>
            {isOwner ? (
              <Button variant="secondary" size="md" onClick={() => setSettingsOpen(true)}>
                <Settings2 className="h-4 w-4" /> Edit
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      <TrackList
        tracks={tracks}
        likedIds={likedIds}
        showHeader
        canManage={isOwner}
        onRemove={isOwner ? (trackId) => void removeTrack(trackId) : undefined}
        onMove={isOwner ? (trackId, direction) => void moveTrack(trackId, direction) : undefined}
        emptyLabel="This playlist is empty. Use the ⋯ menu on any track and choose “Add to playlist”."
      />

      {isOwner ? (
        <PlaylistSettingsDialog
          playlist={{
            id: playlist.id,
            title: playlist.title,
            description: playlist.description,
            coverUrl: playlist.coverUrl,
            isPublic: playlist.isPublic,
          }}
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
        />
      ) : null}
    </div>
  );
}
