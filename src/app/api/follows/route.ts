import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { artists, followedArtists } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { followSchema } from "@/lib/validators";

/** POST /api/follows — toggles following an artist. */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, followSchema);
    if ("response" in parsed) return parsed.response;
    const { artistId } = parsed.data;
    const userId = auth.user.id;

    const artist = await db.select({ id: artists.id }).from(artists).where(eq(artists.id, artistId)).limit(1);
    if (artist.length === 0) return fail("That artist no longer exists.", 404);

    const existing = await db
      .select({ artistId: followedArtists.artistId })
      .from(followedArtists)
      .where(and(eq(followedArtists.userId, userId), eq(followedArtists.artistId, artistId)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(followedArtists).where(and(eq(followedArtists.userId, userId), eq(followedArtists.artistId, artistId)));
      return ok({ following: false });
    }

    await db.insert(followedArtists).values({ userId, artistId });
    return ok({ following: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
