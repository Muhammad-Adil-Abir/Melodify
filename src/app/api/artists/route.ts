import { db } from "@/db";
import { artists } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiAdmin } from "@/lib/http";
import { uniqueSlug } from "@/lib/slug";
import { artistInputSchema } from "@/lib/validators";
import { getArtists } from "@/services/catalog";

/** GET /api/artists — public listing. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const artists = await getArtists({
      limit: Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? 24) || 24)),
      query: url.searchParams.get("query") ?? undefined,
    });
    return ok({ artists });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** POST /api/artists — admin only. */
export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, artistInputSchema);
    if ("response" in parsed) return parsed.response;
    const data = parsed.data;

    const slug = await uniqueSlug("artist", data.name);
    const [created] = await db
      .insert(artists)
      .values({
        name: data.name,
        slug,
        bio: data.bio ?? null,
        imageUrl: data.imageUrl ?? null,
        genre: data.genre ?? null,
        monthlyListeners: data.monthlyListeners ?? 0,
      })
      .returning({ id: artists.id });
    if (!created) return fail("Could not create that artist.", 500);
    return ok({ artist: created }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
