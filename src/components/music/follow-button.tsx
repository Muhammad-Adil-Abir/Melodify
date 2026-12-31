"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FollowButton({
  artistId,
  initialFollowing = false,
  className,
  size = "md",
}: {
  artistId: string;
  initialFollowing?: boolean;
  className?: string;
  size?: "sm" | "md";
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function toggle() {
    const next = !following;
    setFollowing(next);
    setPending(true);
    try {
      const response = await fetch("/api/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ artistId }),
      });
      const json = (await response.json()) as { ok?: boolean; data?: { following: boolean }; error?: string };
      if (!response.ok || !json.ok) {
        setFollowing(!next);
        toast.error(json.error ?? "Could not update following.");
        return;
      }
      setFollowing(Boolean(json.data?.following));
      toast.success(json.data?.following ? "Following artist" : "Unfollowed artist");
      router.refresh();
    } catch {
      setFollowing(!next);
      toast.error("Could not update following. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      onClick={toggle}
      disabled={pending}
      size={size}
      variant={following ? "outline" : "default"}
      className={cn(className)}
      aria-pressed={following}
    >
      {following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
      {following ? "Following" : "Follow"}
    </Button>
  );
}
