"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Disc3, ListPlus, MoreHorizontal, Play, Plus, Trash2, User } from "lucide-react";
import { usePlayer } from "@/store/player";
import { CoverArt } from "@/components/music/cover-art";
import { LikeButton } from "@/components/music/like-button";
import { AddToPlaylistDialog } from "@/components/playlist/add-to-playlist-dialog";
import { Menu, MenuItem } from "@/components/ui/misc";
import { addTrackToQueue, playTracks } from "@/lib/player-actions";
import { cn, formatDuration } from "@/lib/utils";
import type { TrackDTO } from "@/types";

export function EqualizerIcon({ className }: { className?: string }) {
  return (
    <span className={cn("flex h-4 items-end gap-[3px]", className)} aria-hidden>
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className="w-[3px] origin-bottom rounded-full bg-brand"
          style={{ height: "100%", animation: "eq 0.9s ease-in-out infinite", animationDelay: `${bar * 0.18}s` }}
        />
      ))}
    </span>
  );
}

type TrackListProps = {
  tracks: TrackDTO[];
  likedIds?: string[];
  showAlbum?: boolean;
  showCover?: boolean;
  showHeader?: boolean;
  numbered?: boolean;
  canManage?: boolean;
  onRemove?: (trackId: string) => void;
  onMove?: (trackId: string, direction: -1 | 1) => void;
  emptyLabel?: string;
};

export function TrackList({
  tracks,
  likedIds = [],
  showAlbum = true,
  showCover = true,
  showHeader = false,
  numbered = true,
  canManage = false,
  onRemove,
  onMove,
  emptyLabel = "No tracks here yet.",
}: TrackListProps) {
  const [dialogTrack, setDialogTrack] = useState<TrackDTO | null>(null);
  const currentTrackId = usePlayer((state) => state.queue[state.currentIndex]?.id ?? null);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const likedSet = new Set(likedIds);

  if (tracks.length === 0) {
    return <p className="rounded-2xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted">{emptyLabel}</p>;
  }

  return (
    <>
      <div className="w-full">
        {showHeader ? (
          <div className="mb-2 hidden grid-cols-[28px_minmax(0,3fr)_minmax(0,2fr)_auto] items-center gap-4 border-b border-line px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-2 md:grid">
            <span className="text-right">#</span>
            <span>Title</span>
            <span>Album</span>
            <span className="pr-16">Duration</span>
          </div>
        ) : null}

        <ul className="space-y-0.5">
          {tracks.map((track, index) => {
            const isCurrent = currentTrackId === track.id;
            return (
              <li
                key={`${track.id}-${index}`}
                className={cn(
                  "group grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2 transition-colors md:grid-cols-[28px_minmax(0,3fr)_minmax(0,2fr)_auto] md:gap-4",
                  isCurrent ? "bg-white/8" : "hover:bg-white/6",
                )}
              >
                <button
                  type="button"
                  onClick={() => playTracks(tracks, index)}
                  aria-label={`Play ${track.title}`}
                  className="grid h-7 w-7 place-items-center text-sm tabular-nums text-muted-2 transition-colors hover:text-white"
                >
                  {isCurrent && isPlaying ? (
                    <EqualizerIcon />
                  ) : (
                    <>
                      <span className="group-hover:hidden">{numbered ? index + 1 : <Play className="h-3.5 w-3.5" />}</span>
                      <Play className="hidden h-3.5 w-3.5 fill-current text-white group-hover:block" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => playTracks(tracks, index)}
                  className="flex min-w-0 items-center gap-3 text-left"
                >
                  {showCover ? (
                    <CoverArt
                      src={track.coverUrl}
                      alt={track.title}
                      seed={track.albumId ?? track.id}
                      className="h-10 w-10 shrink-0 rounded-lg"
                    />
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-sm font-medium", isCurrent ? "text-brand" : "text-white")}>
                      {track.title}
                    </span>
                    <Link
                      href={`/artist/${track.artistId}`}
                      onClick={(event) => event.stopPropagation()}
                      className="block truncate text-xs text-muted hover:text-white hover:underline"
                    >
                      {track.artistName}
                    </Link>
                  </span>
                </button>

                {showAlbum ? (
                  <div className="hidden min-w-0 md:block">
                    {track.albumId ? (
                      <Link href={`/album/${track.albumId}`} className="truncate text-xs text-muted hover:text-white hover:underline">
                        {track.albumTitle}
                      </Link>
                    ) : (
                      <span className="text-xs text-muted-2">Single</span>
                    )}
                  </div>
                ) : (
                  <span className="hidden md:block" />
                )}

                <div className="flex items-center justify-end gap-0.5">
                  <LikeButton
                    type="song"
                    id={track.id}
                    initialLiked={likedSet.has(track.id)}
                    className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                    label={likedSet.has(track.id) ? `Remove ${track.title} from Liked Songs` : `Like ${track.title}`}
                  />
                  <span className="w-10 text-right text-xs tabular-nums text-muted-2">{formatDuration(track.durationSec)}</span>
                  <Menu
                    align="right"
                    trigger={
                      <button
                        type="button"
                        aria-label={`More options for ${track.title}`}
                        className="grid h-8 w-8 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    }
                  >
                    {(close) => (
                      <>
                        <MenuItem
                          onClick={() => {
                            addTrackToQueue(track, true);
                            close();
                          }}
                        >
                          <ListPlus className="h-4 w-4" /> Play next
                        </MenuItem>
                        <MenuItem
                          onClick={() => {
                            addTrackToQueue(track);
                            close();
                          }}
                        >
                          <Plus className="h-4 w-4" /> Add to queue
                        </MenuItem>
                        <MenuItem
                          onClick={() => {
                            setDialogTrack(track);
                            close();
                          }}
                        >
                          <ListPlus className="h-4 w-4" /> Add to playlist
                        </MenuItem>
                        {track.albumId ? (
                          <MenuItem href={`/album/${track.albumId}`} onClick={close}>
                            <Disc3 className="h-4 w-4" /> Go to album
                          </MenuItem>
                        ) : null}
                        <MenuItem href={`/artist/${track.artistId}`} onClick={close}>
                          <User className="h-4 w-4" /> Go to artist
                        </MenuItem>
                        {canManage && onMove ? (
                          <>
                            <MenuItem
                              disabled={index === 0}
                              onClick={() => {
                                onMove(track.id, -1);
                                close();
                              }}
                            >
                              <ArrowUp className="h-4 w-4" /> Move up
                            </MenuItem>
                            <MenuItem
                              disabled={index === tracks.length - 1}
                              onClick={() => {
                                onMove(track.id, 1);
                                close();
                              }}
                            >
                              <ArrowDown className="h-4 w-4" /> Move down
                            </MenuItem>
                          </>
                        ) : null}
                        {canManage && onRemove ? (
                          <MenuItem
                            className="text-red-300 hover:text-red-200"
                            onClick={() => {
                              onRemove(track.id);
                              close();
                            }}
                          >
                            <Trash2 className="h-4 w-4" /> Remove from playlist
                          </MenuItem>
                        ) : null}
                      </>
                    )}
                  </Menu>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {dialogTrack ? (
        <AddToPlaylistDialog
          trackId={dialogTrack.id}
          trackTitle={dialogTrack.title}
          open={Boolean(dialogTrack)}
          onOpenChange={(open) => {
            if (!open) setDialogTrack(null);
          }}
        />
      ) : null}
    </>
  );
}
