import { eq } from "drizzle-orm";
import { db } from "@/db";
import { albums, artists, tracks } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiAdmin } from "@/lib/http";
import { uniqueSlug } from "@/lib/slug";
import { trackInputSchema } from "@/lib/validators";
import { getAdminTracks } from "@/services/admin";
import { getTracks } from "@/services/catalog";

/** GET /api/tracks — public catalog listing; `scope=admin` returns unpublished rows for admins. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const scope = url.searchParams.get("scope");
    if (scope === "admin") {
      const auth = await requireApiAdmin();
      if ("response" in auth) return auth.response;
      return ok({ tracks: await getAdminTracks(url.searchParams.get("query") ?? undefined) });
    }

    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 24) || 24));
    const offset = Math.max(0, Number(url.searchParams.get("offset") ?? 0) || 0);
    const tracks = await getTracks({
      limit,
      offset,
      genre: url.searchParams.get("genre") ?? undefined,
      query: url.searchParams.get("query") ?? undefined,
      artistId: url.searchParams.get("artistId") ?? undefined,
      albumId: url.searchParams.get("albumId") ?? undefined,
    });
    return ok({ tracks });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** POST /api/tracks — admin only. */
export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, trackInputSchema);
    if ("response" in parsed) return parsed.response;
    const data = parsed.data;

    const artist = await db.select({ id: artists.id }).from(artists).where(eq(artists.id, data.artistId)).limit(1);
    if (artist.length === 0) return fail("Select a valid artist for this track.", 422);
    if (data.albumId) {
      const album = await db.select({ id: albums.id }).from(albums).where(eq(albums.id, data.albumId)).limit(1);
      if (album.length === 0) return fail("Select a valid album for this track.", 422);
    }

    const slug = await uniqueSlug("track", data.title);
    const [created] = await db
      .insert(tracks)
      .values({
        title: data.title,
        slug,
        artistId: data.artistId,
        albumId: data.albumId ?? null,
        audioUrl: data.audioUrl,
        coverUrl: data.coverUrl ?? null,
        durationSec: data.durationSec,
        genre: data.genre ?? null,
        trackNumber: data.trackNumber ?? 1,
        isPublished: data.isPublished ?? true,
      })
      .returning({ id: tracks.id });

    return ok({ track: created }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
