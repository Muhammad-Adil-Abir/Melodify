"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ListMusic,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePlayer } from "@/store/player";
import { audioRef } from "@/components/player/player-provider";
import { CoverArt } from "@/components/music/cover-art";
import { LikeButton } from "@/components/music/like-button";
import { cn, formatDuration } from "@/lib/utils";

export function PlayerBar({ onToggleQueue, queueOpen = false }: { onToggleQueue?: () => void; queueOpen?: boolean }) {
  const current = usePlayer((state) => state.queue[state.currentIndex] ?? null);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const error = usePlayer((state) => state.error);
  const shuffle = usePlayer((state) => state.shuffle);
  const repeat = usePlayer((state) => state.repeat);
  const volume = usePlayer((state) => state.volume);
  const muted = usePlayer((state) => state.muted);
  const currentTime = usePlayer((state) => state.currentTime);
  const storeDuration = usePlayer((state) => state.duration);
  const [dragTime, setDragTime] = useState<number | null>(null);

  const duration = storeDuration > 0 ? storeDuration : (current?.durationSec ?? 0);
  const displayTime = dragTime ?? currentTime;
  const progress = duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;

  function seekTo(seconds: number) {
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.currentTime = seconds;
      } catch {
        /* seeking before metadata is ready is a no-op */
      }
    }
    usePlayer.getState().seek(seconds);
  }

  function setVolume(value: number) {
    usePlayer.getState().setVolume(value);
  }

  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-line/80 bg-[#0a0c11]/95 backdrop-blur-xl">
      {/* Mobile progress line */}
      <div className="absolute inset-x-0 -top-px h-[3px] bg-white/8 md:hidden">
        <div className="h-full bg-brand transition-[width] duration-200" style={{ width: `${progress}%` }} />
      </div>

      <div className="mx-auto flex h-[74px] max-w-[1800px] items-center gap-3 px-3 sm:px-4 md:h-[88px] md:gap-6 md:px-6">
        {/* Left: now playing */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {current ? (
            <>
              <button
                type="button"
                onClick={() => usePlayer.getState().toggle()}
                className="relative shrink-0"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                <CoverArt
                  src={current.coverUrl}
                  alt={current.title}
                  seed={current.albumId ?? current.id}
                  className="h-12 w-12 md:h-14 md:w-14"
                  priority
                />
                <span className="absolute inset-0 grid place-items-center rounded-xl bg-black/50 opacity-0 transition-opacity hover:opacity-100">
                  {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </span>
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{current.title}</p>
                <Link
                  href={`/artist/${current.artistId}`}
                  className="block truncate text-xs text-muted transition-colors hover:text-white hover:underline"
                >
                  {current.artistName}
                </Link>
                {error ? <p className="mt-0.5 hidden truncate text-[11px] text-red-400 md:block">{error}</p> : null}
              </div>
              <LikeButton type="song" id={current.id} size="sm" className="hidden sm:inline-flex" label="Like this song" />
            </>
          ) : (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white/80">Nothing playing yet</p>
              <p className="truncate text-xs text-muted-2">Pick a track from Home or Search to start listening</p>
            </div>
          )}
        </div>

        {/* Center: transport + progress */}
        <div className="flex shrink-0 flex-col items-center gap-1 md:w-[44%] md:max-w-[680px] md:gap-1.5">
          <div className="flex items-center gap-1 md:gap-2">
            <button
              type="button"
              onClick={() => usePlayer.getState().toggleShuffle()}
              aria-label={shuffle ? "Disable shuffle" : "Enable shuffle"}
              aria-pressed={shuffle}
              title="Shuffle"
              className={cn(
                "hidden h-9 w-9 place-items-center rounded-full transition-colors hover:bg-white/10 sm:grid",
                shuffle ? "text-brand" : "text-muted hover:text-white",
              )}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => usePlayer.getState().previous()}
              aria-label="Previous track"
              className="grid h-9 w-9 place-items-center rounded-full text-white transition-colors hover:bg-white/10 disabled:opacity-40"
              disabled={!current}
            >
              <SkipBack className="h-5 w-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => usePlayer.getState().toggle()}
              disabled={!current}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="grid h-11 w-11 place-items-center rounded-full bg-white text-black transition-all hover:scale-105 disabled:opacity-40"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => usePlayer.getState().next()}
              aria-label="Next track"
              className="grid h-9 w-9 place-items-center rounded-full text-white transition-colors hover:bg-white/10 disabled:opacity-40"
              disabled={!current}
            >
              <SkipForward className="h-5 w-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={() => usePlayer.getState().cycleRepeat()}
              aria-label={`Repeat ${repeat}`}
              title={`Repeat: ${repeat}`}
              className={cn(
                "hidden h-9 w-9 place-items-center rounded-full transition-colors hover:bg-white/10 sm:grid",
                repeat === "off" ? "text-muted hover:text-white" : "text-brand",
              )}
            >
              {repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
            </button>
          </div>

          <div className="hidden w-full items-center gap-2 md:flex">
            <span className="w-10 text-right text-[11px] tabular-nums text-muted">{formatDuration(displayTime)}</span>
            <input
              type="range"
              className="melodify-range h-1 w-full"
              min={0}
              max={Math.max(1, Math.floor(duration))}
              step={1}
              value={Math.floor(displayTime)}
              onChange={(event) => {
                const value = Number(event.target.value);
                setDragTime(value);
                seekTo(value);
              }}
              onPointerUp={() => setDragTime(null)}
              onMouseUp={() => setDragTime(null)}
              onTouchEnd={() => setDragTime(null)}
              onKeyUp={() => setDragTime(null)}
              disabled={!current || duration <= 0}
              aria-label="Seek"
              style={{ ["--range-progress" as string]: `${progress}%` }}
            />
            <span className="w-10 text-[11px] tabular-nums text-muted">{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Right: queue + volume */}
        <div className="flex flex-1 items-center justify-end gap-1.5 md:gap-2">
          <button
            type="button"
            onClick={onToggleQueue}
            aria-label="Toggle queue"
            aria-pressed={queueOpen}
            title="Queue"
            className={cn(
              "grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-white/10",
              queueOpen ? "text-brand" : "text-muted hover:text-white",
            )}
          >
            <ListMusic className="h-[18px] w-[18px]" />
          </button>
          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => usePlayer.getState().toggleMute()}
              aria-label={muted ? "Unmute" : "Mute"}
              className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
            >
              <VolumeIcon className="h-[18px] w-[18px]" />
            </button>
            <input
              type="range"
              className="melodify-range h-1 w-24"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              aria-label="Volume"
              style={{ ["--range-progress" as string]: `${(muted ? 0 : volume) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {error ? (
        <div className="border-t border-red-500/20 bg-red-500/10 px-4 py-1.5 text-center text-[11px] text-red-300 md:hidden">
          {error}
        </div>
      ) : null}
    </div>
  );
}
