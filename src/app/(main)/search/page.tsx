import Link from "next/link";
import { SearchX } from "lucide-react";
import { AlbumCard, ArtistCard, CardGrid, PlaylistCard } from "@/components/music/cards";
import { SearchForm } from "@/components/music/search-form";
import { SearchHistory } from "@/components/music/search-history";
import { TrackList } from "@/components/music/track-list";
import { EmptyState, SectionHeader } from "@/components/ui/misc";
import { GENRE_CARDS } from "@/constants";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { getPublicPlaylists, getTracks, searchCatalog } from "@/services/catalog";
import { getLikedSongIds, getSearchHistory } from "@/services/library";

export const metadata = { title: "Search" };
export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "all", label: "Everything" },
  { key: "songs", label: "Songs" },
  { key: "albums", label: "Albums" },
  { key: "artists", label: "Artists" },
  { key: "playlists", label: "Playlists" },
];

type PageProps = { searchParams: Promise<{ q?: string; filter?: string }> };

export default async function SearchPage({ searchParams }: PageProps) {
  const { q, filter = "all" } = await searchParams;
  const user = await requireUser();
  const query = (q ?? "").trim();
  const activeFilter = FILTERS.some((item) => item.key === filter) ? filter : "all";

  const [history, likedIds] = await Promise.all([getSearchHistory(user.id), getLikedSongIds(user.id)]);
  const results = query ? await searchCatalog(query, 12) : null;
  const trending = query ? [] : await getTracks({ limit: 8 });
  const publicPlaylists = query ? [] : await getPublicPlaylists({ limit: 6 });

  const totalResults = results
    ? results.tracks.length + results.albums.length + results.artists.length + results.playlists.length
    : 0;

  const showSongs = activeFilter === "all" || activeFilter === "songs";
  const showAlbums = activeFilter === "all" || activeFilter === "albums";
  const showArtists = activeFilter === "all" || activeFilter === "artists";
  const showPlaylists = activeFilter === "all" || activeFilter === "playlists";

  return (
    <div className="space-y-10">
      <section>
        <h1 className="mb-4 text-2xl font-extrabold tracking-tight sm:text-3xl">Search</h1>
        <SearchForm initialQuery={query} />
      </section>

      {!results ? (
        <>
          <SearchHistory items={history} />

          <section>
            <SectionHeader title="Trending right now" subtitle="Start with what everyone is playing" />
            <TrackList tracks={trending} likedIds={likedIds} showHeader />
          </section>

          {publicPlaylists.length > 0 ? (
            <section>
              <SectionHeader title="Public playlists" subtitle="Community-curated collections" />
              <CardGrid>{publicPlaylists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}</CardGrid>
            </section>
          ) : null}

          <section>
            <SectionHeader title="Browse all" subtitle="Explore by mood and genre" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {GENRE_CARDS.map((category) => (
                <Link
                  key={category.name}
                  href={`/genre/${encodeURIComponent(category.name)}`}
                  className={`relative h-24 overflow-hidden rounded-2xl bg-gradient-to-br ${category.gradient} p-4 transition-transform duration-200 hover:scale-[1.02]`}
                >
                  <span className="text-base font-bold text-white drop-shadow">{category.name}</span>
                  <span className="absolute -bottom-4 -right-3 h-20 w-20 rotate-12 rounded-xl bg-black/25" />
                </Link>
              ))}
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {FILTERS.map((item) => (
              <Link
                key={item.key}
                href={`/search?q=${encodeURIComponent(query)}&filter=${item.key}`}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  activeFilter === item.key
                    ? "border-brand/60 bg-brand/15 text-brand"
                    : "border-line text-muted hover:border-white/30 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {totalResults === 0 ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" />}
              title={`No results for “${query}”`}
              description="Check the spelling, or try a different artist, album, or genre."
            />
          ) : (
            <div className="space-y-10">
              {showSongs && results.tracks.length > 0 ? (
                <section>
                  <SectionHeader title="Songs" subtitle={`${results.tracks.length} matching tracks`} />
                  <TrackList tracks={results.tracks} likedIds={likedIds} showHeader />
                </section>
              ) : null}

              {showAlbums && results.albums.length > 0 ? (
                <section>
                  <SectionHeader title="Albums" subtitle={`${results.albums.length} matching albums`} />
                  <CardGrid>{results.albums.map((album) => <AlbumCard key={album.id} album={album} />)}</CardGrid>
                </section>
              ) : null}

              {showArtists && results.artists.length > 0 ? (
                <section>
                  <SectionHeader title="Artists" subtitle={`${results.artists.length} matching artists`} />
                  <CardGrid>{results.artists.map((artist) => <ArtistCard key={artist.id} artist={artist} />)}</CardGrid>
                </section>
              ) : null}

              {showPlaylists && results.playlists.length > 0 ? (
                <section>
                  <SectionHeader title="Playlists" subtitle={`${results.playlists.length} matching playlists`} />
                  <CardGrid>{results.playlists.map((playlist) => <PlaylistCard key={playlist.id} playlist={playlist} />)}</CardGrid>
                </section>
              ) : null}

              {totalResults > 0 &&
              ((showSongs && results.tracks.length === 0 && activeFilter === "songs") ||
                (showAlbums && results.albums.length === 0 && activeFilter === "albums") ||
                (showArtists && results.artists.length === 0 && activeFilter === "artists") ||
                (showPlaylists && results.playlists.length === 0 && activeFilter === "playlists")) ? (
                <EmptyState title="Nothing in this category" description="Try another filter or a different search term." />
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  );
}
