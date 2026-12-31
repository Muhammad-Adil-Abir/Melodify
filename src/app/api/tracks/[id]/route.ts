import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tracks } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiAdmin } from "@/lib/http";
import { trackInputSchema } from "@/lib/validators";
import { getTrackById } from "@/services/catalog";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const track = await getTrackById(id);
    if (!track) return fail("Track not found.", 404);
    return ok({ track });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** PATCH /api/tracks/[id] — admin only. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const parsed = await parseBody(request, trackInputSchema.partial());
    if ("response" in parsed) return parsed.response;
    const data = parsed.data;

    const existing = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.id, id)).limit(1);
    if (existing.length === 0) return fail("Track not found.", 404);

    await db
      .update(tracks)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.artistId !== undefined ? { artistId: data.artistId } : {}),
        ...(data.albumId !== undefined ? { albumId: data.albumId } : {}),
        ...(data.genre !== undefined ? { genre: data.genre } : {}),
        ...(data.audioUrl !== undefined ? { audioUrl: data.audioUrl } : {}),
        ...(data.coverUrl !== undefined ? { coverUrl: data.coverUrl } : {}),
        ...(data.durationSec !== undefined ? { durationSec: data.durationSec } : {}),
        ...(data.trackNumber !== undefined ? { trackNumber: data.trackNumber } : {}),
        ...(data.isPublished !== undefined ? { isPublished: data.isPublished } : {}),
        updatedAt: new Date(),
      })
      .where(eq(tracks.id, id));

    return ok({ updated: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** DELETE /api/tracks/[id] — admin only. */
export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const deleted = await db.delete(tracks).where(eq(tracks.id, id)).returning({ id: tracks.id });
    if (deleted.length === 0) return fail("Track not found.", 404);
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
