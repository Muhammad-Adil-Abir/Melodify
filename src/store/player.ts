"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { TrackDTO } from "@/types";

export type RepeatMode = "off" | "all" | "one";

type PlayerState = {
  queue: TrackDTO[];
  /** Playback order (indices into `queue`) — regenerated when shuffle changes. */
  order: number[];
  currentIndex: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isLoading: boolean;
  error: string | null;

  playQueue: (tracks: TrackDTO[], startIndex?: number) => void;
  playTrack: (track: TrackDTO) => void;
  toggle: () => void;
  play: () => void;
  pause: () => void;
  next: (fromEnd?: boolean) => void;
  previous: () => void;
  playAt: (index: number) => void;
  seek: (seconds: number) => void;
  setProgress: (currentTime: number, duration: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (track: TrackDTO, next?: boolean) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
};

function shuffledOrder(length: number, first?: number): number[] {
  const rest = Array.from({ length }, (_, i) => i).filter((i) => i !== first);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return first === undefined ? rest : [first, ...rest];
}

function linearOrder(length: number): number[] {
  return Array.from({ length }, (_, i) => i);
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => ({
      queue: [],
      order: [],
      currentIndex: -1,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      volume: 0.85,
      muted: false,
      shuffle: false,
      repeat: "off",
      isLoading: false,
      error: null,

      playQueue: (tracks, startIndex = 0) => {
        if (tracks.length === 0) return;
        const index = Math.min(Math.max(startIndex, 0), tracks.length - 1);
        const { shuffle } = get();
        set({
          queue: tracks,
          order: shuffle ? shuffledOrder(tracks.length, index) : linearOrder(tracks.length),
          currentIndex: index,
          isPlaying: true,
          currentTime: 0,
          duration: tracks[index]?.durationSec ?? 0,
          error: null,
        });
      },

      playTrack: (track) => {
        const { queue, shuffle } = get();
        const existing = queue.findIndex((item) => item.id === track.id);
        if (existing >= 0) {
          set({ currentIndex: existing, isPlaying: true, currentTime: 0, error: null });
          return;
        }
        const nextQueue = [...queue, track];
        set({
          queue: nextQueue,
          order: shuffle ? shuffledOrder(nextQueue.length) : linearOrder(nextQueue.length),
          currentIndex: nextQueue.length - 1,
          isPlaying: true,
          currentTime: 0,
          duration: track.durationSec,
          error: null,
        });
      },

      toggle: () => {
        const { queue, currentIndex, isPlaying } = get();
        if (queue.length === 0) return;
        if (currentIndex < 0) {
          set({ currentIndex: 0, isPlaying: true });
          return;
        }
        set({ isPlaying: !isPlaying });
      },

      play: () => {
        if (get().queue.length > 0) set({ isPlaying: true });
      },

      pause: () => set({ isPlaying: false }),

      next: (fromEnd = false) => {
        const { order, currentIndex, repeat, queue } = get();
        if (queue.length === 0) return;
        const position = order.indexOf(currentIndex);
        const lastPosition = order.length - 1;

        if (repeat === "one" && fromEnd) {
          set({ currentTime: 0, isPlaying: true });
          return;
        }
        if (position === -1 || position === lastPosition) {
          if (repeat === "all") {
            const nextIndex = order[0] ?? 0;
            set({ currentIndex: nextIndex, currentTime: 0, isPlaying: true });
            return;
          }
          if (fromEnd) {
            // End of queue with repeat off: stop at the final track.
            set({ isPlaying: false, currentTime: 0 });
            return;
          }
          set({ currentIndex: order[0] ?? 0, currentTime: 0, isPlaying: true });
          return;
        }
        const nextIndex = order[position + 1];
        set({ currentIndex: nextIndex, currentTime: 0, isPlaying: true });
      },

      previous: () => {
        const { order, currentIndex, currentTime } = get();
        if (order.length === 0) return;
        if (currentTime > 3) {
          set({ currentTime: 0 });
          return;
        }
        const position = order.indexOf(currentIndex);
        if (position <= 0) {
          set({ currentTime: 0 });
          return;
        }
        set({ currentIndex: order[position - 1], currentTime: 0, isPlaying: true });
      },

      playAt: (index) => {
        const { queue } = get();
        if (index < 0 || index >= queue.length) return;
        set({ currentIndex: index, currentTime: 0, isPlaying: true, error: null });
      },

      seek: (seconds) => set({ currentTime: Math.max(0, seconds) }),

      setProgress: (currentTime, duration) =>
        set((state) => ({
          currentTime,
          duration: duration > 0 && Number.isFinite(duration) ? duration : state.duration,
        })),

      setVolume: (volume) => set({ volume: Math.min(1, Math.max(0, volume)), muted: false }),

      toggleMute: () => set((state) => ({ muted: !state.muted })),

      toggleShuffle: () =>
        set((state) => {
          const shuffle = !state.shuffle;
          return {
            shuffle,
            order: shuffle ? shuffledOrder(state.queue.length, state.currentIndex) : linearOrder(state.queue.length),
          };
        }),

      cycleRepeat: () =>
        set((state) => ({
          repeat: state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off",
        })),

      addToQueue: (track, next = false) => {
        const { queue, order, currentIndex, shuffle } = get();
        if (queue.some((item) => item.id === track.id)) return;
        const nextQueue = [...queue];
        if (next && currentIndex >= 0) {
          nextQueue.splice(currentIndex + 1, 0, track);
          const newIndex = currentIndex + 1;
          const newOrder = order.map((value) => (value > currentIndex ? value + 1 : value));
          const position = newOrder.indexOf(currentIndex);
          newOrder.splice(position + 1, 0, newIndex);
          set({ queue: nextQueue, order: newOrder, currentIndex });
          return;
        }
        nextQueue.push(track);
        const newIndex = nextQueue.length - 1;
        set({
          queue: nextQueue,
          order: shuffle ? [...order, newIndex] : linearOrder(nextQueue.length),
          currentIndex,
        });
      },

      removeFromQueue: (index) => {
        const { queue, order, currentIndex, isPlaying } = get();
        if (index < 0 || index >= queue.length) return;
        const nextQueue = queue.filter((_, i) => i !== index);
        if (nextQueue.length === 0) {
          set({ queue: [], order: [], currentIndex: -1, isPlaying: false, currentTime: 0, duration: 0 });
          return;
        }
        const nextOrder = order.filter((value) => value !== index).map((value) => (value > index ? value - 1 : value));
        let nextIndex = currentIndex;
        if (index === currentIndex) nextIndex = nextOrder[0] ?? 0;
        else if (index < currentIndex) nextIndex = currentIndex - 1;
        set({
          queue: nextQueue,
          order: nextOrder,
          currentIndex: nextIndex,
          isPlaying: index === currentIndex ? isPlaying : isPlaying,
          currentTime: index === currentIndex ? 0 : get().currentTime,
        });
      },

      clearQueue: () => set({ queue: [], order: [], currentIndex: -1, isPlaying: false, currentTime: 0, duration: 0, error: null }),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error, isPlaying: error ? false : get().isPlaying, isLoading: false }),
    }),
    {
      name: "melodify-player",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        queue: state.queue,
        order: state.order,
        currentIndex: state.currentIndex,
        volume: state.volume,
        muted: state.muted,
        shuffle: state.shuffle,
        repeat: state.repeat,
      }),
    },
  ),
);

export const currentTrackSelector = (state: PlayerState) => state.queue[state.currentIndex] ?? null;
