import { eq } from "drizzle-orm";
import { db } from "@/db";
import { albums, artists } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiAdmin } from "@/lib/http";
import { uniqueSlug } from "@/lib/slug";
import { albumInputSchema } from "@/lib/validators";
import { getAlbums } from "@/services/catalog";

/** GET /api/albums — public listing, optionally filtered by artist or query. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const albums = await getAlbums({
      limit: Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 24) || 24)),
      artistId: url.searchParams.get("artistId") ?? undefined,
      query: url.searchParams.get("query") ?? undefined,
      sort: url.searchParams.get("sort") === "recent" ? "recent" : "popular",
    });
    return ok({ albums });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** POST /api/albums — admin only. */
export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, albumInputSchema);
    if ("response" in parsed) return parsed.response;
    const data = parsed.data;

    const artist = await db.select({ id: artists.id }).from(artists).where(eq(artists.id, data.artistId)).limit(1);
    if (artist.length === 0) return fail("Select a valid artist for this album.", 422);

    const slug = await uniqueSlug("album", data.title);
    const [created] = await db
      .insert(albums)
      .values({
        title: data.title,
        slug,
        artistId: data.artistId,
        coverUrl: data.coverUrl ?? null,
        genre: data.genre ?? null,
        releaseYear: data.releaseYear ?? new Date().getFullYear(),
        type: data.type ?? "album",
      })
      .returning({ id: albums.id });

    return ok({ album: created }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
