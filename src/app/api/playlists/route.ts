import { db } from "@/db";
import { playlists } from "@/db/schema";
import { handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { playlistInputSchema } from "@/lib/validators";
import { getPublicPlaylists } from "@/services/catalog";
import { getUserPlaylists } from "@/services/library";

/** GET /api/playlists — `?mine=1` returns the signed-in user's playlists. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("mine") === "1") {
      const auth = await requireApiUser();
      if ("response" in auth) return auth.response;
      return ok({ playlists: await getUserPlaylists(auth.user.id) });
    }
    const playlists = await getPublicPlaylists({
      limit: Math.min(60, Math.max(1, Number(url.searchParams.get("limit") ?? 24) || 24)),
      query: url.searchParams.get("query") ?? undefined,
    });
    return ok({ playlists });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** POST /api/playlists — creates a playlist owned by the signed-in user. */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, playlistInputSchema);
    if ("response" in parsed) return parsed.response;
    const { title, description, coverUrl, isPublic } = parsed.data;

    const [created] = await db
      .insert(playlists)
      .values({
        userId: auth.user.id,
        title,
        description: description ?? null,
        coverUrl: coverUrl ?? null,
        isPublic: isPublic ?? true,
      })
      .returning();

    if (!created) return ok({ error: "Could not create that playlist." }, 500);
    return ok(
      {
        playlist: {
          id: created.id,
          title: created.title,
          description: created.description,
          coverUrl: created.coverUrl,
          isPublic: created.isPublic,
          userId: created.userId,
          trackCount: 0,
        },
      },
      201,
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
