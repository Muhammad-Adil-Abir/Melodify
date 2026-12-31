import { ArtistManager } from "@/components/admin/artist-manager";
import { getArtists } from "@/services/catalog";

export const dynamic = "force-dynamic";

export default async function AdminArtistsPage() {
  const artists = await getArtists({ limit: 200 });
  return <ArtistManager artists={artists} />;
}
