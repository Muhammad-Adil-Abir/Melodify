import { notFound } from "next/navigation";
import { AlbumCard, CardGrid } from "@/components/music/cards";
import { PlayAllButton } from "@/components/music/play-all-button";
import { TrackList } from "@/components/music/track-list";
import { EmptyState, SectionHeader } from "@/components/ui/misc";
import { GENRE_CARDS } from "@/constants";
import { requireUser } from "@/lib/auth";
import { getAlbums, getTracks } from "@/services/catalog";
import { getLikedSongIds } from "@/services/library";

type PageProps = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { name } = await params;
  return { title: decodeURIComponent(name) };
}

export default async function GenrePage({ params }: PageProps) {
  const { name } = await params;
  const genre = decodeURIComponent(name);
  if (!genre || genre.length > 60) notFound();

  const user = await requireUser();
  const [tracks, albums, likedIds] = await Promise.all([
    getTracks({ genre, limit: 40 }),
    getAlbums({ limit: 12 }),
    getLikedSongIds(user.id),
  ]);
  const relatedAlbums = albums.filter((album) => album.genre === genre).slice(0, 10);
  const card = GENRE_CARDS.find((item) => item.name.toLowerCase() === genre.toLowerCase());

  return (
    <div className="space-y-10">
      <section
        className={`relative overflow-hidden rounded-3xl border border-line p-6 sm:p-10 ${
          card ? `bg-gradient-to-br ${card.gradient}` : "bg-gradient-to-br from-emerald-800 to-surface"
        }`}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-white/80">Category</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-5xl">{genre}</h1>
        <p className="mt-2 text-sm text-white/80">
          {tracks.length} {tracks.length === 1 ? "track" : "tracks"} in this category
        </p>
        <div className="mt-6">
          <PlayAllButton tracks={tracks} label={`Play ${genre}`} />
        </div>
      </section>

      {tracks.length === 0 ? (
        <EmptyState
          title={`Nothing in ${genre} yet`}
          description="This category has no published tracks. Explore other genres from the search page."
        />
      ) : (
        <section>
          <SectionHeader title={`Popular in ${genre}`} />
          <TrackList tracks={tracks} likedIds={likedIds} showHeader />
        </section>
      )}

      {relatedAlbums.length > 0 ? (
        <section>
          <SectionHeader title={`${genre} albums`} />
          <CardGrid>{relatedAlbums.map((album) => <AlbumCard key={album.id} album={album} />)}</CardGrid>
        </section>
      ) : null}
    </div>
  );
}
