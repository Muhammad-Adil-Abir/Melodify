import { notFound } from "next/navigation";
import { PlaylistView } from "@/components/playlist/playlist-view";
import { requireUser } from "@/lib/auth";
import { getPlaylistDetail } from "@/services/catalog";
import { getLikedSongIds } from "@/services/library";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const detail = await getPlaylistDetail(id, null);
  return { title: detail ? detail.playlist.title : "Playlist" };
}

export default async function PlaylistPage({ params }: PageProps) {
  const { id } = await params;
  const user = await requireUser();
  const [detail, likedIds] = await Promise.all([getPlaylistDetail(id, user.id), getLikedSongIds(user.id)]);
  if (!detail) notFound();

  return (
    <PlaylistView
      playlist={detail.playlist}
      tracks={detail.tracks}
      liked={detail.liked}
      likedIds={likedIds}
      isOwner={detail.isOwner || user.role === "admin"}
      totalSeconds={detail.totalSeconds}
    />
  );
}
