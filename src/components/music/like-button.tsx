"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type LikeButtonProps = {
  type: "song" | "album" | "playlist";
  id: string;
  initialLiked?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
  showLabel?: boolean;
};

export function LikeButton({ type, id, initialLiked = false, className, size = "sm", label, showLabel = false }: LikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const iconSize = size === "lg" ? "h-6 w-6" : size === "md" ? "h-5 w-5" : "h-4 w-4";

  async function toggle(event: React.MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    const next = !liked;
    setLiked(next);
    try {
      const response = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      const json = (await response.json()) as { ok?: boolean; data?: { liked: boolean }; error?: string };
      if (!response.ok || !json.ok) {
        setLiked(!next);
        toast.error(json.error ?? "Could not update your library.");
        return;
      }
      setLiked(Boolean(json.data?.liked));
      if (json.data?.liked) {
        toast.success(type === "song" ? "Added to Liked Songs" : type === "album" ? "Saved to Your Library" : "Saved playlist");
      }
      startTransition(() => router.refresh());
    } catch {
      setLiked(!next);
      toast.error("Could not update your library. Check your connection.");
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={liked}
      aria-label={label ?? (liked ? "Remove from library" : "Add to library")}
      title={label ?? (liked ? "Remove from library" : "Add to library")}
      className={cn(
        "inline-flex items-center gap-2 rounded-full transition-all duration-200 disabled:opacity-60",
        showLabel ? "h-10 border border-line px-4 text-sm hover:border-white/30" : "grid h-9 w-9 place-items-center hover:bg-white/10",
        liked ? "text-brand" : "text-muted hover:text-white",
        className,
      )}
    >
      <Heart className={cn(iconSize, "transition-transform", liked && "scale-110 fill-current", pending && "animate-pulse")} />
      {showLabel ? <span>{liked ? "In your library" : label ?? "Save"}</span> : null}
    </button>
  );
}
