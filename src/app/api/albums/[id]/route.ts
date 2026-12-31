import { eq } from "drizzle-orm";
import { db } from "@/db";
import { albums } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { fail, handleRouteError, ok, parseBody, requireApiAdmin } from "@/lib/http";
import { albumInputSchema } from "@/lib/validators";
import { getAlbumDetail } from "@/services/catalog";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const viewer = await getSessionUser();
    const detail = await getAlbumDetail(id, viewer?.id ?? null);
    if (!detail) return fail("Album not found.", 404);
    return ok(detail);
  } catch (error) {
    return handleRouteError(error);
  }
}

/** PATCH /api/albums/[id] — admin only. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const parsed = await parseBody(request, albumInputSchema.partial());
    if ("response" in parsed) return parsed.response;
    const data = parsed.data;

    const existing = await db.select({ id: albums.id }).from(albums).where(eq(albums.id, id)).limit(1);
    if (existing.length === 0) return fail("Album not found.", 404);

    await db
      .update(albums)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.artistId !== undefined ? { artistId: data.artistId } : {}),
        ...(data.coverUrl !== undefined ? { coverUrl: data.coverUrl } : {}),
        ...(data.genre !== undefined ? { genre: data.genre } : {}),
        ...(data.releaseYear !== undefined ? { releaseYear: data.releaseYear } : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        updatedAt: new Date(),
      })
      .where(eq(albums.id, id));

    return ok({ updated: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** DELETE /api/albums/[id] — admin only. Tracks are kept and become singles. */
export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const deleted = await db.delete(albums).where(eq(albums.id, id)).returning({ id: albums.id });
    if (deleted.length === 0) return fail("Album not found.", 404);
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
