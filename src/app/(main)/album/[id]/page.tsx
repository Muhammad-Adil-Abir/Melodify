import Link from "next/link";
import { notFound } from "next/navigation";
import { LikeButton } from "@/components/music/like-button";
import { CoverArt } from "@/components/music/cover-art";
import { PlayAllButton } from "@/components/music/play-all-button";
import { TrackList } from "@/components/music/track-list";
import { Badge } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { formatLongDuration } from "@/lib/utils";
import { getAlbumDetail } from "@/services/catalog";
import { getLikedSongIds } from "@/services/library";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const detail = await getAlbumDetail(id, null);
  return { title: detail ? detail.album.title : "Album" };
}

export default async function AlbumPage({ params }: PageProps) {
  const { id } = await params;
  const user = await requireUser();
  const [detail, likedIds] = await Promise.all([getAlbumDetail(id, user.id), getLikedSongIds(user.id)]);
  if (!detail) notFound();

  const { album, tracks, liked, totalSeconds } = detail;

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-6 rounded-3xl border border-line bg-gradient-to-b from-surface-3/80 to-surface p-6 sm:flex-row sm:items-end sm:p-8">
        <CoverArt
          src={album.coverUrl}
          alt={album.title}
          seed={album.id}
          className="h-40 w-40 shrink-0 rounded-2xl shadow-2xl sm:h-52 sm:w-52"
          priority
        />
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-brand">
            {album.type === "single" ? "Single" : album.type === "ep" ? "EP" : "Album"}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{album.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <Link href={`/artist/${album.artistId}`} className="font-semibold text-white hover:underline">
              {album.artistName}
            </Link>
            <span>·</span>
            <span>{album.releaseYear ?? "—"}</span>
            <span>·</span>
            <span>{tracks.length} tracks</span>
            <span>·</span>
            <span>{formatLongDuration(totalSeconds)}</span>
            {album.genre ? <Badge tone="neutral">{album.genre}</Badge> : null}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PlayAllButton tracks={tracks} label="Play" />
            <LikeButton
              type="album"
              id={album.id}
              initialLiked={liked}
              size="md"
              showLabel
              label="Save album"
              className="rounded-full"
            />
          </div>
        </div>
      </section>

      <TrackList tracks={tracks} likedIds={likedIds} showHeader numbered emptyLabel="This album has no published tracks yet." />
    </div>
  );
}
