import { eq } from "drizzle-orm";
import { db } from "@/db";
import { artists } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { fail, handleRouteError, ok, parseBody, requireApiAdmin } from "@/lib/http";
import { artistInputSchema } from "@/lib/validators";
import { getArtistDetail } from "@/services/catalog";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const viewer = await getSessionUser();
    const detail = await getArtistDetail(id, viewer?.id ?? null);
    if (!detail) return fail("Artist not found.", 404);
    return ok(detail);
  } catch (error) {
    return handleRouteError(error);
  }
}

/** PATCH /api/artists/[id] — admin only. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const parsed = await parseBody(request, artistInputSchema.partial());
    if ("response" in parsed) return parsed.response;
    const data = parsed.data;

    const existing = await db.select({ id: artists.id }).from(artists).where(eq(artists.id, id)).limit(1);
    if (existing.length === 0) return fail("Artist not found.", 404);

    await db
      .update(artists)
      .set({
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.bio !== undefined ? { bio: data.bio } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
        ...(data.genre !== undefined ? { genre: data.genre } : {}),
        ...(data.monthlyListeners !== undefined ? { monthlyListeners: data.monthlyListeners } : {}),
        updatedAt: new Date(),
      })
      .where(eq(artists.id, id));

    return ok({ updated: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** DELETE /api/artists/[id] — admin only. Cascades to the artist's albums and tracks. */
export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const deleted = await db.delete(artists).where(eq(artists.id, id)).returning({ id: artists.id });
    if (deleted.length === 0) return fail("Artist not found.", 404);
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
