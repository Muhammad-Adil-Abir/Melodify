import { notFound } from "next/navigation";
import { AlbumCard, CardGrid } from "@/components/music/cards";
import { CoverArt } from "@/components/music/cover-art";
import { FollowButton } from "@/components/music/follow-button";
import { PlayAllButton } from "@/components/music/play-all-button";
import { TrackList } from "@/components/music/track-list";
import { SectionHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { formatCount } from "@/lib/utils";
import { getArtistDetail } from "@/services/catalog";
import { getLikedSongIds } from "@/services/library";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const detail = await getArtistDetail(id, null);
  return { title: detail ? detail.artist.name : "Artist" };
}

export default async function ArtistPage({ params }: PageProps) {
  const { id } = await params;
  const user = await requireUser();
  const [detail, likedIds] = await Promise.all([getArtistDetail(id, user.id), getLikedSongIds(user.id)]);
  if (!detail) notFound();

  const { artist, topTracks, albums, singles } = detail;

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface">
        {artist.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artist.imageUrl} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-30" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/80 to-transparent" />
        <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-end sm:p-8">
          <CoverArt
            src={artist.imageUrl}
            alt={artist.name}
            seed={artist.id}
            label={artist.name}
            rounded="rounded-full"
            className="h-32 w-32 shrink-0 shadow-2xl sm:h-44 sm:w-44"
            priority
          />
          <div className="min-w-0">
            {artist.genre ? (
              <p className="text-[11px] font-bold uppercase tracking-widest text-brand">{artist.genre}</p>
            ) : null}
            <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{artist.name}</h1>
            <p className="mt-2 text-sm text-muted">
              {formatCount(artist.monthlyListeners)} monthly listeners
              {typeof artist.followers === "number" ? ` · ${formatCount(artist.followers)} followers` : ""}
            </p>
            {artist.bio ? <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{artist.bio}</p> : null}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <PlayAllButton tracks={topTracks} label="Play" />
              <FollowButton artistId={artist.id} initialFollowing={Boolean(artist.isFollowing)} />
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHeader title="Popular tracks" subtitle="Most played songs by this artist" />
        <TrackList tracks={topTracks} likedIds={likedIds} showHeader emptyLabel="No published tracks yet." />
      </section>

      {albums.length > 0 ? (
        <section>
          <SectionHeader title="Albums" subtitle="Full-length releases" />
          <CardGrid>{albums.map((album) => <AlbumCard key={album.id} album={album} />)}</CardGrid>
        </section>
      ) : null}

      {singles.length > 0 ? (
        <section>
          <SectionHeader title="Singles & EPs" subtitle="Shorter releases" />
          <CardGrid>{singles.map((album) => <AlbumCard key={album.id} album={album} />)}</CardGrid>
        </section>
      ) : null}
    </div>
  );
}
