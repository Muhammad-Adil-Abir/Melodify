import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { playlistTracks, playlists, tracks } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { playlistTrackInputSchema, reorderTracksSchema } from "@/lib/validators";

type Params = { params: Promise<{ id: string }> };

async function assertOwnership(playlistId: string, userId: string, role: "user" | "admin") {
  const rows = await db.select({ id: playlists.id, userId: playlists.userId }).from(playlists).where(eq(playlists.id, playlistId)).limit(1);
  const playlist = rows[0];
  if (!playlist) return { error: fail("Playlist not found.", 404) };
  if (playlist.userId !== userId && role !== "admin") return { error: fail("You can only change your own playlists.", 403) };
  return { playlist };
}

/** POST /api/playlists/[id]/tracks — add a track to a playlist. */
export async function POST(request: Request, { params }: Params) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const ownership = await assertOwnership(id, auth.user.id, auth.user.role);
    if ("error" in ownership) return ownership.error;

    const parsed = await parseBody(request, playlistTrackInputSchema);
    if ("response" in parsed) return parsed.response;

    const track = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.id, parsed.data.trackId)).limit(1);
    if (track.length === 0) return fail("That track no longer exists.", 404);

    const existing = await db
      .select({ id: playlistTracks.id })
      .from(playlistTracks)
      .where(and(eq(playlistTracks.playlistId, id), eq(playlistTracks.trackId, parsed.data.trackId)))
      .limit(1);
    if (existing.length > 0) return fail("That track is already in this playlist.", 409);

    const positionRows = await db
      .select({ next: sql<number>`coalesce(max(${playlistTracks.position}) + 1, 0)::int` })
      .from(playlistTracks)
      .where(eq(playlistTracks.playlistId, id));

    await db.insert(playlistTracks).values({
      playlistId: id,
      trackId: parsed.data.trackId,
      position: positionRows[0]?.next ?? 0,
    });
    await db.update(playlists).set({ updatedAt: new Date() }).where(eq(playlists.id, id));

    return ok({ added: true }, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}

/** PATCH /api/playlists/[id]/tracks — reorder tracks (full ordered id list). */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const ownership = await assertOwnership(id, auth.user.id, auth.user.role);
    if ("error" in ownership) return ownership.error;

    const parsed = await parseBody(request, reorderTracksSchema);
    if ("response" in parsed) return parsed.response;

    const current = await db
      .select({ trackId: playlistTracks.trackId })
      .from(playlistTracks)
      .where(eq(playlistTracks.playlistId, id));
    const owned = new Set(current.map((row) => row.trackId));
    if (parsed.data.trackIds.some((trackId) => !owned.has(trackId))) {
      return fail("One or more tracks are not part of this playlist.", 422);
    }

    for (const [index, trackId] of parsed.data.trackIds.entries()) {
      await db
        .update(playlistTracks)
        .set({ position: index })
        .where(and(eq(playlistTracks.playlistId, id), eq(playlistTracks.trackId, trackId)));
    }
    await db.update(playlists).set({ updatedAt: new Date() }).where(eq(playlists.id, id));

    return ok({ reordered: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** DELETE /api/playlists/[id]/tracks — remove a track from the playlist. */
export async function DELETE(request: Request, { params }: Params) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const ownership = await assertOwnership(id, auth.user.id, auth.user.role);
    if ("error" in ownership) return ownership.error;

    const parsed = await parseBody(request, playlistTrackInputSchema);
    if ("response" in parsed) return parsed.response;

    const removed = await db
      .delete(playlistTracks)
      .where(and(eq(playlistTracks.playlistId, id), eq(playlistTracks.trackId, parsed.data.trackId)))
      .returning({ id: playlistTracks.id });
    if (removed.length === 0) return fail("That track is not in this playlist.", 404);

    await db.update(playlists).set({ updatedAt: new Date() }).where(eq(playlists.id, id));
    return ok({ removed: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
