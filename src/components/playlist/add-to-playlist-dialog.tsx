"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ListPlus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { CoverArt } from "@/components/music/cover-art";
import type { PlaylistDTO } from "@/types";

export function AddToPlaylistDialog({
  trackId,
  trackTitle,
  open,
  onOpenChange,
}: {
  trackId: string;
  trackTitle?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [newTitle, setNewTitle] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: playlists = [], isLoading, isError } = useQuery<PlaylistDTO[]>({
    queryKey: ["my-playlists"],
    enabled: open,
    queryFn: async () => {
      const response = await fetch("/api/playlists?mine=1");
      const json = (await response.json()) as { ok?: boolean; data?: { playlists: PlaylistDTO[] } };
      if (!json.ok) throw new Error("Failed to load playlists");
      return json.data?.playlists ?? [];
    },
  });

  async function addToPlaylist(playlistId: string, playlistTitle: string) {
    setBusy(playlistId);
    try {
      const response = await fetch(`/api/playlists/${playlistId}/tracks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not add that track.");
        return;
      }
      toast.success(`Added to ${playlistTitle}`);
      onOpenChange(false);
    } catch {
      toast.error("Could not add that track. Check your connection.");
    } finally {
      setBusy(null);
    }
  }

  async function createAndAdd() {
    const title = newTitle.trim();
    if (title.length < 1) {
      toast.error("Give your playlist a name first.");
      return;
    }
    setBusy("new");
    try {
      const response = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, isPublic: true }),
      });
      const json = (await response.json()) as { ok?: boolean; data?: { playlist: PlaylistDTO }; error?: string };
      if (!response.ok || !json.ok || !json.data?.playlist) {
        toast.error(json.error ?? "Could not create that playlist.");
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["my-playlists"] });
      await addToPlaylist(json.data.playlist.id, title);
      setNewTitle("");
    } catch {
      toast.error("Could not create that playlist.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Add to playlist" description={trackTitle ? `Choose a playlist for “${trackTitle}”.` : undefined}>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder="New playlist name"
              maxLength={100}
              aria-label="New playlist name"
            />
            <Button onClick={createAndAdd} disabled={busy === "new"}>
              <Plus className="h-4 w-4" />
              Create
            </Button>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-14 animate-pulse rounded-xl bg-white/5" />
              ))}
            </div>
          ) : isError ? (
            <p className="text-sm text-red-400">Could not load your playlists. Please try again.</p>
          ) : playlists.length === 0 ? (
            <p className="flex items-center gap-2 rounded-xl border border-dashed border-line px-4 py-6 text-sm text-muted">
              <ListPlus className="h-4 w-4" /> You don&apos;t have any playlists yet — create your first one above.
            </p>
          ) : (
            <ul className="max-h-[320px] space-y-1 overflow-y-auto pr-1">
              {playlists.map((playlist) => (
                <li key={playlist.id}>
                  <button
                    type="button"
                    disabled={busy === playlist.id}
                    onClick={() => addToPlaylist(playlist.id, playlist.title)}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/6 disabled:opacity-60"
                  >
                    <CoverArt
                      src={playlist.coverUrl}
                      alt={playlist.title}
                      seed={playlist.id}
                      label={playlist.title}
                      className="h-10 w-10 shrink-0 rounded-lg"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white">{playlist.title}</span>
                      <span className="block truncate text-xs text-muted">
                        {playlist.trackCount} tracks · {playlist.isPublic ? "Public" : "Private"}
                      </span>
                    </span>
                    <Plus className="h-4 w-4 shrink-0 text-muted" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
