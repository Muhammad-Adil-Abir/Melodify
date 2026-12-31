import { Heart } from "lucide-react";
import { PlayAllButton } from "@/components/music/play-all-button";
import { TrackList } from "@/components/music/track-list";
import { EmptyState } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { formatLongDuration } from "@/lib/utils";
import { getLikedSongIds, getLikedSongs } from "@/services/library";

export const metadata = { title: "Liked Songs" };
export const dynamic = "force-dynamic";

export default async function LikedPage() {
  const user = await requireUser();
  const [songs, likedIds] = await Promise.all([getLikedSongs(user.id), getLikedSongIds(user.id)]);
  const totalSeconds = songs.reduce((sum, track) => sum + track.durationSec, 0);

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 rounded-3xl border border-line bg-gradient-to-br from-emerald-900/60 via-surface to-surface p-6 sm:flex-row sm:items-end sm:p-8">
        <span className="grid h-32 w-32 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand to-emerald-800 text-[#04170c] shadow-2xl sm:h-44 sm:w-44">
          <Heart className="h-14 w-14 fill-current sm:h-20 sm:w-20" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand">Playlist</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-5xl">Liked Songs</h1>
          <p className="mt-2 text-sm text-muted">
            {user.displayName} · {songs.length} songs{songs.length > 0 ? ` · ${formatLongDuration(totalSeconds)}` : ""}
          </p>
          {songs.length > 0 ? (
            <div className="mt-5">
              <PlayAllButton tracks={songs} label="Play liked songs" />
            </div>
          ) : null}
        </div>
      </section>

      {songs.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-5 w-5" />}
          title="Songs you like will appear here"
          description="Tap the heart icon on any track to save it to your Liked Songs."
        />
      ) : (
        <TrackList tracks={songs} likedIds={likedIds} showHeader />
      )}
    </div>
  );
}
