import Link from "next/link";
import { Compass } from "lucide-react";
import { AlbumCard, ArtistCard, CardGrid, PlaylistCard, TrackCard } from "@/components/music/cards";
import { PlayAllButton } from "@/components/music/play-all-button";
import { TrackList } from "@/components/music/track-list";
import { Button } from "@/components/ui/button";
import { EmptyState, SectionHeader } from "@/components/ui/misc";
import { APP_TAGLINE, GENRE_CARDS } from "@/constants";
import { seedDatabase } from "@/db/seed";
import { requireUser } from "@/lib/auth";
import { greeting } from "@/lib/utils";
import { getHomeData } from "@/services/catalog";
import { getLikedSongIds } from "@/services/library";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await requireUser();
  // Guarantees the catalog exists on a freshly provisioned database.
  await seedDatabase({ onlyIfEmpty: true, silent: true });

  const [home, likedIds] = await Promise.all([getHomeData(user.id), getLikedSongIds(user.id)]);
  const trending = home.sections.find((section) => section.key === "trending")?.items ?? [];
  const madeForYou = home.sections.find((section) => section.key === "made-for-you")?.items ?? [];
  const genres = GENRE_CARDS.slice(0, 8);

  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/brand/hero.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
        <div className="relative px-6 py-9 sm:px-10 sm:py-14">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brand">{greeting()}</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            {user.displayName}
          </h1>
          <p className="mt-3 max-w-lg text-sm text-muted sm:text-base">
            {APP_TAGLINE} — {trending.length} tracks, {home.popularAlbums.length} albums and{" "}
            {home.featuredPlaylists.length} curated playlists are waiting for you.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <PlayAllButton tracks={trending} label="Play trending" />
            {madeForYou.length > 0 ? (
              <PlayAllButton tracks={madeForYou} label="Play my mix" variant="outline" />
            ) : null}
            <Button asChild variant="ghost" size="lg">
              <Link href="/search">
                <Compass className="h-4 w-4" /> Browse everything
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Recently played */}
      {home.recentlyPlayed.length > 0 ? (
        <section>
          <SectionHeader title="Jump back in" subtitle="Pick up where you left off" />
          <CardGrid>
            {home.recentlyPlayed.map((track, index) => (
              <TrackCard key={track.id} track={track} tracks={home.recentlyPlayed} index={index} />
            ))}
          </CardGrid>
        </section>
      ) : (
        <section>
          <SectionHeader title="Recently played" subtitle="Your listening history will appear here" />
          <EmptyState
            icon={<Compass className="h-5 w-5" />}
            title="Nothing played yet"
            description="Press play on any track and Melodify will remember it for you."
          />
        </section>
      )}

      {/* Trending */}
      <section>
        <SectionHeader
          title="Trending tracks"
          subtitle="The most played songs on Melodify right now"
          action={<PlayAllButton tracks={trending} label="Play all" size="sm" />}
        />
        <TrackList tracks={trending} likedIds={likedIds} showHeader />
      </section>

      {/* Featured playlists */}
      <section>
        <SectionHeader title="Featured playlists" subtitle="Hand-picked by the Melodify curators" />
        {home.featuredPlaylists.length > 0 ? (
          <CardGrid>
            {home.featuredPlaylists.map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ))}
          </CardGrid>
        ) : (
          <EmptyState title="No public playlists yet" description="Public playlists will show up here as soon as they are created." />
        )}
      </section>

      {/* Popular albums */}
      <section>
        <SectionHeader title="Popular albums" subtitle="What listeners have on repeat" />
        <CardGrid>
          {home.popularAlbums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </CardGrid>
      </section>

      {/* Made for you */}
      {madeForYou.length > 0 ? (
        <section>
          <SectionHeader
            title="Made for you"
            subtitle="Recommendations based on your likes and listening history"
            action={<PlayAllButton tracks={madeForYou} label="Play mix" size="sm" variant="outline" />}
          />
          <TrackList tracks={madeForYou} likedIds={likedIds} showCover />
        </section>
      ) : null}

      {/* Popular artists */}
      <section>
        <SectionHeader title="Popular artists" subtitle="Artists listeners are following" />
        <CardGrid>
          {home.popularArtists.map((artist) => (
            <ArtistCard key={artist.id} artist={artist} />
          ))}
        </CardGrid>
      </section>

      {/* New releases */}
      <section>
        <SectionHeader title="New releases" subtitle="The freshest drops in the catalog" />
        <CardGrid>
          {home.newReleases.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </CardGrid>
      </section>

      {/* Categories */}
      <section>
        <SectionHeader title="Browse categories" subtitle="Jump straight into a mood" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {genres.map((category) => (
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
    </div>
  );
}
