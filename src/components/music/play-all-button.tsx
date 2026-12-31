"use client";

import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { playTracks } from "@/lib/player-actions";
import type { TrackDTO } from "@/types";

export function PlayAllButton({
  tracks,
  label = "Play",
  className,
  size = "lg",
  variant = "default",
}: {
  tracks: TrackDTO[];
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "default" | "outline" | "secondary";
}) {
  return (
    <Button
      size={size}
      variant={variant}
      className={className}
      disabled={tracks.length === 0}
      onClick={() => playTracks(tracks, 0)}
    >
      <Play className="h-4 w-4 fill-current" />
      {label}
    </Button>
  );
}
