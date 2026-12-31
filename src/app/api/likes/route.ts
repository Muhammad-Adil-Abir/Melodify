import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { albums, likedAlbums, likedPlaylists, likedSongs, playlists, tracks } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { likeSchema } from "@/lib/validators";

/** POST /api/likes — toggles a like on a song, album, or playlist. */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, likeSchema);
    if ("response" in parsed) return parsed.response;
    const { type, id } = parsed.data;
    const userId = auth.user.id;

    if (type === "song") {
      const target = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.id, id)).limit(1);
      if (target.length === 0) return fail("That song no longer exists.", 404);

      const existing = await db
        .select({ trackId: likedSongs.trackId })
        .from(likedSongs)
        .where(and(eq(likedSongs.userId, userId), eq(likedSongs.trackId, id)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(likedSongs).where(and(eq(likedSongs.userId, userId), eq(likedSongs.trackId, id)));
        return ok({ liked: false });
      }
      await db.insert(likedSongs).values({ userId, trackId: id });
      return ok({ liked: true });
    }

    if (type === "album") {
      const target = await db.select({ id: albums.id }).from(albums).where(eq(albums.id, id)).limit(1);
      if (target.length === 0) return fail("That album no longer exists.", 404);

      const existing = await db
        .select({ albumId: likedAlbums.albumId })
        .from(likedAlbums)
        .where(and(eq(likedAlbums.userId, userId), eq(likedAlbums.albumId, id)))
        .limit(1);

      if (existing.length > 0) {
        await db.delete(likedAlbums).where(and(eq(likedAlbums.userId, userId), eq(likedAlbums.albumId, id)));
        return ok({ liked: false });
      }
      await db.insert(likedAlbums).values({ userId, albumId: id });
      return ok({ liked: true });
    }

    const target = await db.select({ id: playlists.id }).from(playlists).where(eq(playlists.id, id)).limit(1);
    if (target.length === 0) return fail("That playlist no longer exists.", 404);

    const existing = await db
      .select({ playlistId: likedPlaylists.playlistId })
      .from(likedPlaylists)
      .where(and(eq(likedPlaylists.userId, userId), eq(likedPlaylists.playlistId, id)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(likedPlaylists).where(and(eq(likedPlaylists.userId, userId), eq(likedPlaylists.playlistId, id)));
      return ok({ liked: false });
    }
    await db.insert(likedPlaylists).values({ userId, playlistId: id });
    return ok({ liked: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
