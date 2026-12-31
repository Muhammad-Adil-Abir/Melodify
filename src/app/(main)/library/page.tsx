import Link from "next/link";
import { Clock, Heart, Library, ListMusic, Users } from "lucide-react";
import { AlbumCard, ArtistCard, CardGrid, PlaylistCard } from "@/components/music/cards";
import { CoverArt } from "@/components/music/cover-art";
import { TrackList } from "@/components/music/track-list";
import { CreatePlaylistButton } from "@/components/playlist/playlist-dialogs";
import { EmptyState, SectionHeader } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { formatDuration, timeAgo } from "@/lib/utils";
import { getLibraryData, getLikedSongIds } from "@/services/library";

export const metadata = { title: "Your Library" };
export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const user = await requireUser();
  const [data, likedIds] = await Promise.all([getLibraryData(user.id), getLikedSongIds(user.id)]);

  const stats = [
    { label: "Liked songs", value: data.stats.likedCount, icon: Heart },
    { label: "Playlists", value: data.stats.playlistCount, icon: ListMusic },
    { label: "Tracks played", value: data.stats.plays, icon: Clock },
    { label: "Following", value: data.followedArtists.length, icon: Users },
  ];

  return (
    <div className="space-y-12">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brand">Collection</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Your Library</h1>
          <p className="mt-2 text-sm text-muted">
            Everything you have saved, created and played — stored in your Melodify account.
          </p>
        </div>
        <CreatePlaylistButton />
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4">
            <stat.icon className="h-4 w-4 text-brand" />
            <p className="mt-3 text-2xl font-bold tabular-nums">{stat.value}</p>
            <p className="text-xs text-muted">{stat.label}</p>
          </div>
        ))}
      </section>

      <section>
        <SectionHeader title="Your playlists" subtitle="Playlists you created on Melodify" />
        {data.playlists.length === 0 ? (
          <EmptyState
            icon={<ListMusic className="h-5 w-5" />}
            title="No playlists yet"
            description="Create a playlist, then add songs from anywhere in the app using the ⋯ menu."
            action={<div className="mt-2"><CreatePlaylistButton size="sm" /></div>}
          />
        ) : (
          <CardGrid>
            {data.playlists.map((playlist) => (
              <PlaylistCard key={playlist.id} playlist={playlist} />
            ))}
          </CardGrid>
        )}
      </section>

      <section>
        <SectionHeader
          title="Liked songs"
          subtitle={`${data.likedSongs.length} saved ${data.likedSongs.length === 1 ? "track" : "tracks"}`}
          action={
            <Link href="/liked" className="text-sm font-semibold text-brand hover:underline">
              Open Liked Songs
            </Link>
          }
        />
        {data.likedSongs.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-5 w-5" />}
            title="Nothing liked yet"
            description="Tap the heart on any track to save it here."
          />
        ) : (
          <TrackList tracks={data.likedSongs.slice(0, 6)} likedIds={likedIds} showAlbum />
        )}
      </section>

      <section>
        <SectionHeader title="Saved albums" subtitle="Albums you have added to your library" />
        {data.likedAlbums.length === 0 ? (
          <EmptyState icon={<Library className="h-5 w-5" />} title="No saved albums" description="Open any album and press Save album to keep it here." />
        ) : (
          <CardGrid>
            {data.likedAlbums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </CardGrid>
        )}
      </section>

      <section>
        <SectionHeader title="Artists you follow" subtitle="New releases from these artists will surface in your feed" />
        {data.followedArtists.length === 0 ? (
          <EmptyState icon={<Users className="h-5 w-5" />} title="You are not following anyone yet" description="Open an artist page and press Follow." />
        ) : (
          <CardGrid>
            {data.followedArtists.map((artist) => (
              <ArtistCard key={artist.id} artist={artist} />
            ))}
          </CardGrid>
        )}
      </section>

      <section>
        <SectionHeader title="Recently played" subtitle="Your latest sessions" />
        {data.recentlyPlayed.length === 0 ? (
          <EmptyState icon={<Clock className="h-5 w-5" />} title="No listening history yet" description="Play a track and it will appear here instantly." />
        ) : (
          <TrackList tracks={data.recentlyPlayed} likedIds={likedIds} showAlbum />
        )}
      </section>

      <section>
        <SectionHeader title="Listening history" subtitle="Raw play log from your account" />
        {data.history.length === 0 ? (
          <EmptyState icon={<Clock className="h-5 w-5" />} title="Nothing logged yet" description="Each play you start is logged here with the time it happened." />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {data.history.map((entry) => (
              <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
                <CoverArt src={entry.coverUrl} alt={entry.title} seed={entry.trackId} className="h-10 w-10 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{entry.title}</p>
                  <p className="truncate text-xs text-muted">{entry.artistName}</p>
                </div>
                <span className="hidden text-xs tabular-nums text-muted-2 sm:block">{formatDuration(Math.round(entry.msPlayed / 1000))}</span>
                <span className="w-24 text-right text-xs text-muted-2">{timeAgo(entry.playedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
