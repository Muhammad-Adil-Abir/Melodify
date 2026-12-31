"use client";

import { ListMusic, Trash2, X } from "lucide-react";
import { usePlayer } from "@/store/player";
import { CoverArt } from "@/components/music/cover-art";
import { IconButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { cn, formatDuration } from "@/lib/utils";

export function QueuePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queue = usePlayer((state) => state.queue);
  const currentIndex = usePlayer((state) => state.currentIndex);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const upcoming = queue.map((track, index) => ({ track, index })).filter((item) => item.index !== currentIndex);

  return (
    <aside
      className={cn(
        "fixed right-0 top-0 z-[60] flex h-full w-[min(92vw,360px)] flex-col border-l border-line bg-surface transition-transform duration-300 xl:sticky xl:top-0 xl:z-auto xl:h-[calc(100vh-88px)] xl:w-[330px] xl:shrink-0 xl:translate-x-0 xl:border-l-0 xl:bg-transparent",
        open ? "translate-x-0" : "translate-x-full xl:hidden",
      )}
      aria-label="Playback queue"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-4 xl:px-5">
        <div className="flex items-center gap-2">
          <ListMusic className="h-4 w-4 text-brand" />
          <h2 className="text-sm font-bold uppercase tracking-wide text-white">Queue</h2>
          <span className="rounded-full bg-white/8 px-2 py-0.5 text-[11px] text-muted">{queue.length}</span>
        </div>
        <div className="flex items-center gap-1">
          {queue.length > 0 ? (
            <IconButton size="icon-sm" aria-label="Clear queue" title="Clear queue" onClick={() => usePlayer.getState().clearQueue()}>
              <Trash2 className="h-4 w-4" />
            </IconButton>
          ) : null}
          <IconButton size="icon-sm" className="xl:hidden" aria-label="Close queue" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 xl:px-3">
        {queue.length === 0 ? (
          <EmptyState
            icon={<ListMusic className="h-5 w-5" />}
            title="Your queue is empty"
            description="Play an album, playlist or track and it will show up here."
            className="py-10"
          />
        ) : (
          <div className="space-y-5">
            <div>
              <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-2">Now playing</p>
              {queue[currentIndex] ? (
                <div className="flex items-center gap-3 rounded-xl bg-white/6 px-3 py-2.5">
                  <CoverArt
                    src={queue[currentIndex].coverUrl}
                    alt={queue[currentIndex].title}
                    seed={queue[currentIndex].albumId ?? queue[currentIndex].id}
                    className="h-11 w-11 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-brand">{queue[currentIndex].title}</p>
                    <p className="truncate text-xs text-muted">{queue[currentIndex].artistName}</p>
                  </div>
                  <span className="text-[11px] tabular-nums text-muted">{formatDuration(queue[currentIndex].durationSec)}</span>
                </div>
              ) : (
                <p className="px-2 text-sm text-muted">Nothing playing.</p>
              )}
            </div>

            {upcoming.length > 0 ? (
              <div>
                <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-muted-2">
                  Up next · {upcoming.length}
                </p>
                <ul className="space-y-0.5">
                  {upcoming.map(({ track, index }) => (
                    <li key={`${track.id}-${index}`} className="group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/6">
                      <button
                        type="button"
                        onClick={() => usePlayer.getState().playAt(index)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <CoverArt src={track.coverUrl} alt={track.title} seed={track.albumId ?? track.id} className="h-10 w-10 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-white">{track.title}</span>
                          <span className="block truncate text-xs text-muted">{track.artistName}</span>
                        </span>
                      </button>
                      <span className="text-[11px] tabular-nums text-muted-2">{formatDuration(track.durationSec)}</span>
                      <button
                        type="button"
                        onClick={() => usePlayer.getState().removeFromQueue(index)}
                        aria-label={`Remove ${track.title} from queue`}
                        className="grid h-7 w-7 place-items-center rounded-full text-muted-2 opacity-0 transition-all hover:bg-white/10 hover:text-white group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="px-2 text-sm text-muted">
                {isPlaying ? "That's the last track in the queue." : "Nothing else queued."}
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
