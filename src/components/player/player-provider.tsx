"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePlayer } from "@/store/player";

/** Single shared audio element — one playback instance for the whole app. */
export const audioRef: { current: HTMLAudioElement | null } = { current: null };

export function PlayerProvider({ children }: { children: ReactNode }) {
  const loadedIdRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(0);
  const playingRef = useRef(false);

  const currentId = usePlayer((state) => state.queue[state.currentIndex]?.id ?? null);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const volume = usePlayer((state) => state.volume);
  const muted = usePlayer((state) => state.muted);

  /* Rehydrate persisted preferences/queue on the client only (avoids SSR mismatch). */
  useEffect(() => {
    void usePlayer.persist.rehydrate();
  }, []);

  /* Create the shared audio element and wire up its events once. */
  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;

    const onTimeUpdate = () => {
      usePlayer.getState().setProgress(audio.currentTime, audio.duration || 0);
    };
    const onLoadedMetadata = () => {
      usePlayer.getState().setProgress(audio.currentTime, audio.duration || 0);
    };
    const onWaiting = () => usePlayer.getState().setLoading(true);
    const onPlaying = () => {
      usePlayer.getState().setLoading(false);
      usePlayer.getState().setError(null);
    };
    const onError = () => {
      loadedIdRef.current = null;
      usePlayer.getState().setError("This track could not be played. It may be unavailable or in an unsupported format.");
    };
    const onEnded = () => {
      flushPlay(true);
      usePlayer.getState().next(true);
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("durationchange", onLoadedMetadata);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("error", onError);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("durationchange", onLoadedMetadata);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("error", onError);
      audio.removeEventListener("ended", onEnded);
      audio.removeAttribute("src");
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Report completed/partial plays to the listening history endpoint. */
  function flushPlay(finished = false) {
    const state = usePlayer.getState();
    const track = state.queue[state.currentIndex];
    const audio = audioRef.current;
    if (!track || !audio) return;
    const elapsedMs = Math.round((audio.currentTime || 0) * 1000);
    const durationMs = Math.round((audio.duration || track.durationSec) * 1000);
    const msPlayed = finished ? durationMs : elapsedMs;
    if (!finished && msPlayed < 3000) return;
    startedAtRef.current = Date.now();
    void fetch("/api/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackId: track.id, msPlayed: Math.min(msPlayed, 24 * 60 * 60 * 1000) }),
      keepalive: true,
    }).catch(() => undefined);
  }

  /* Load a new source when the current track changes. */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const state = usePlayer.getState();
    const track = state.queue[state.currentIndex];
    if (!track) {
      audio.pause();
      audio.removeAttribute("src");
      loadedIdRef.current = null;
      return;
    }
    if (loadedIdRef.current !== track.id) {
      if (loadedIdRef.current) flushPlay(false);
      loadedIdRef.current = track.id;
      startedAtRef.current = Date.now();
      audio.src = track.audioUrl;
      audio.load();
      state.setLoading(true);
    }
    audio.volume = state.volume;
    audio.muted = state.muted;
    if (state.isPlaying) {
      void audio.play().catch((error: DOMException) => {
        if (error?.name !== "AbortError" && error?.name !== "NotAllowedError") {
          usePlayer.getState().setError("Playback was blocked. Try pressing play again.");
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);

  /* Play / pause without reloading the source. */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playingRef.current === isPlaying) {
      // still make sure state matches (e.g. after rehydration)
      if (isPlaying && audio.paused && loadedIdRef.current) {
        void audio.play().catch(() => undefined);
      }
      return;
    }
    playingRef.current = isPlaying;
    if (isPlaying) {
      if (audio.src) void audio.play().catch(() => undefined);
    } else {
      audio.pause();
      flushPlay(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  /* Volume + mute. */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  return <>{children}</>;
}
