import { AlbumManager } from "@/components/admin/album-manager";
import { getAlbums, getArtists } from "@/services/catalog";

export const dynamic = "force-dynamic";

export default async function AdminAlbumsPage() {
  const [albums, artists] = await Promise.all([getAlbums({ limit: 200 }), getArtists({ limit: 200 })]);
  return (
    <AlbumManager albums={albums} artists={artists.map((artist) => ({ id: artist.id, name: artist.name }))} />
  );
}
