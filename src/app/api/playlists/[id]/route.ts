import { eq } from "drizzle-orm";
import { db } from "@/db";
import { playlists } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { fail, handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { playlistInputSchema } from "@/lib/validators";
import { getPlaylistDetail } from "@/services/catalog";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const viewer = await getSessionUser();
    const detail = await getPlaylistDetail(id, viewer?.id ?? null);
    if (!detail) return fail("Playlist not found or it is private.", 404);
    return ok(detail);
  } catch (error) {
    return handleRouteError(error);
  }
}

/** PATCH /api/playlists/[id] — owner or admin only. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const parsed = await parseBody(request, playlistInputSchema.partial());
    if ("response" in parsed) return parsed.response;
    const data = parsed.data;

    const rows = await db.select({ id: playlists.id, userId: playlists.userId }).from(playlists).where(eq(playlists.id, id)).limit(1);
    const playlist = rows[0];
    if (!playlist) return fail("Playlist not found.", 404);
    if (playlist.userId !== auth.user.id && auth.user.role !== "admin") {
      return fail("You can only edit your own playlists.", 403);
    }

    await db
      .update(playlists)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.coverUrl !== undefined ? { coverUrl: data.coverUrl } : {}),
        ...(data.isPublic !== undefined ? { isPublic: data.isPublic } : {}),
        updatedAt: new Date(),
      })
      .where(eq(playlists.id, id));

    return ok({ updated: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** DELETE /api/playlists/[id] — owner or admin only. */
export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const rows = await db.select({ id: playlists.id, userId: playlists.userId }).from(playlists).where(eq(playlists.id, id)).limit(1);
    const playlist = rows[0];
    if (!playlist) return fail("Playlist not found.", 404);
    if (playlist.userId !== auth.user.id && auth.user.role !== "admin") {
      return fail("You can only delete your own playlists.", 403);
    }

    await db.delete(playlists).where(eq(playlists.id, id));
    return ok({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
