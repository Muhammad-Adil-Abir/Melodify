import { TrackManager } from "@/components/admin/track-manager";
import { getAdminTracks } from "@/services/admin";
import { getAlbums, getArtists } from "@/services/catalog";

export const dynamic = "force-dynamic";

export default async function AdminTracksPage() {
  const [tracks, artists, albums] = await Promise.all([
    getAdminTracks(),
    getArtists({ limit: 200 }),
    getAlbums({ limit: 200 }),
  ]);

  return (
    <TrackManager
      tracks={tracks}
      artists={artists.map((artist) => ({ id: artist.id, name: artist.name }))}
      albums={albums.map((album) => ({ id: album.id, title: album.title, artistId: album.artistId, coverUrl: album.coverUrl }))}
    />
  );
}
