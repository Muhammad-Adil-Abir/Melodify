"use client";

import { toast } from "sonner";
import { usePlayer } from "@/store/player";
import type { TrackDTO } from "@/types";

export function playTracks(tracks: TrackDTO[], index = 0) {
  if (tracks.length === 0) {
    toast.error("Nothing to play here yet.");
    return;
  }
  usePlayer.getState().playQueue(tracks, index);
}

/**
 * Loads a collection (album / playlist / artist top tracks) from the API and
 * starts playback. Used by the play buttons on cards and detail pages.
 */
export async function playCollectionFromApi(url: string, key: "tracks" | "topTracks" = "tracks") {
  try {
    const response = await fetch(url);
    const json = (await response.json()) as { ok?: boolean; data?: Record<string, unknown>; error?: string };
    if (!json.ok || !json.data) {
      toast.error(json.error ?? "Could not load that collection.");
      return;
    }
    const items = (json.data[key] ?? json.data.tracks ?? []) as TrackDTO[];
    if (!Array.isArray(items) || items.length === 0) {
      toast.error("There are no playable tracks here yet.");
      return;
    }
    usePlayer.getState().playQueue(items, 0);
  } catch {
    toast.error("Could not start playback. Check your connection and try again.");
  }
}

export function addTrackToQueue(track: TrackDTO, playNext = false) {
  usePlayer.getState().addToQueue(track, playNext);
  toast.success(playNext ? "Added to play next" : "Added to queue", { description: track.title });
}
