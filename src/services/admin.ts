import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { albums, artists, likedSongs, listeningHistory, playlistTracks, playlists, profiles, tracks, userRoles } from "@/db/schema";
import { mapTrack, trackSelect } from "@/services/catalog";
import type { TrackDTO } from "@/types";

export async function getAdminStats() {
  const [users, trackStats, albumRows, artistRows, playlistRows, playsByDay] = await Promise.all([
    db.select({ value: sql<number>`count(*)::int` }).from(profiles),
    db
      .select({
        total: sql<number>`count(*)::int`,
        published: sql<number>`count(*) filter (where ${tracks.isPublished})::int`,
        plays: sql<number>`coalesce(sum(${tracks.plays}),0)::int`,
      })
      .from(tracks),
    db.select({ value: sql<number>`count(*)::int` }).from(albums),
    db.select({ value: sql<number>`count(*)::int` }).from(artists),
    db.select({ value: sql<number>`count(*)::int` }).from(playlists),
    db
      .select({ day: sql<string>`to_char(date_trunc('day', ${listeningHistory.playedAt}), 'YYYY-MM-DD')`, listens: sql<number>`count(*)::int` })
      .from(listeningHistory)
      .groupBy(sql`date_trunc('day', ${listeningHistory.playedAt})`)
      .orderBy(sql`date_trunc('day', ${listeningHistory.playedAt}) desc`)
      .limit(14),
  ]);

  return {
    users: users[0]?.value ?? 0,
    tracks: trackStats[0]?.total ?? 0,
    publishedTracks: trackStats[0]?.published ?? 0,
    totalPlays: trackStats[0]?.plays ?? 0,
    albums: albumRows[0]?.value ?? 0,
    artists: artistRows[0]?.value ?? 0,
    playlists: playlistRows[0]?.value ?? 0,
    playsByDay: playsByDay.reverse(),
  };
}

export type AdminStats = Awaited<ReturnType<typeof getAdminStats>>;

export async function getAdminUsers(query?: string) {
  const like = `%${query ?? ""}%`;
  const rows = await db
    .select({
      id: profiles.id,
      email: profiles.email,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
      bio: profiles.bio,
      provider: profiles.provider,
      emailVerified: profiles.emailVerified,
      isSuspended: profiles.isSuspended,
      createdAt: profiles.createdAt,
      role: userRoles.role,
      playlistCount: sql<number>`(select count(*)::int from ${playlists} where ${playlists.userId} = ${profiles.id})`,
      likedCount: sql<number>`(select count(*)::int from ${likedSongs} where ${likedSongs.userId} = ${profiles.id})`,
    })
    .from(profiles)
    .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
    .where(query ? or(ilike(profiles.email, like), ilike(profiles.displayName, like)) : undefined)
    .orderBy(desc(profiles.createdAt))
    .limit(100);

  return rows.map((row) => ({
    ...row,
    role: row.role === "admin" ? ("admin" as const) : ("user" as const),
    createdAt: row.createdAt.toISOString(),
  }));
}

export type AdminUser = Awaited<ReturnType<typeof getAdminUsers>>[number];

/** All tracks, including unpublished ones, for the admin catalog table. */
export async function getAdminTracks(query?: string): Promise<TrackDTO[]> {
  const like = `%${query ?? ""}%`;
  const rows = await db
    .select({ ...trackSelect, createdAt: tracks.createdAt, trackNumber: tracks.trackNumber })
    .from(tracks)
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(query ? ilike(tracks.title, like) : undefined)
    .orderBy(desc(tracks.createdAt))
    .limit(200);
  return rows.map(mapTrack);
}

export async function getRecentActivity() {
  const [listens, signups, topTracks] = await Promise.all([
    db
      .select({
        id: listeningHistory.id,
        playedAt: listeningHistory.playedAt,
        trackTitle: tracks.title,
        userName: profiles.displayName,
        trackId: tracks.id,
      })
      .from(listeningHistory)
      .innerJoin(tracks, eq(tracks.id, listeningHistory.trackId))
      .innerJoin(profiles, eq(profiles.id, listeningHistory.userId))
      .orderBy(desc(listeningHistory.playedAt))
      .limit(8),
    db
      .select({ id: profiles.id, displayName: profiles.displayName, email: profiles.email, createdAt: profiles.createdAt })
      .from(profiles)
      .orderBy(desc(profiles.createdAt))
      .limit(5),
    db
      .select({ ...trackSelect, totalPlays: tracks.plays })
      .from(tracks)
      .innerJoin(artists, eq(artists.id, tracks.artistId))
      .leftJoin(albums, eq(albums.id, tracks.albumId))
      .orderBy(desc(tracks.plays))
      .limit(5),
  ]);

  return {
    listens: listens.map((row) => ({ ...row, playedAt: row.playedAt.toISOString() })),
    signups: signups.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    topTracks: topTracks.map(mapTrack),
  };
}

export async function getAdminCatalogCounts() {
  const [trackRow, albumRow, artistRow, playlistRow, unpublished] = await Promise.all([
    db.select({ value: sql<number>`count(*)::int` }).from(tracks),
    db.select({ value: sql<number>`count(*)::int` }).from(albums),
    db.select({ value: sql<number>`count(*)::int` }).from(artists),
    db.select({ value: sql<number>`count(*)::int` }).from(playlists),
    db
      .select({ value: sql<number>`count(*)::int` })
      .from(tracks)
      .where(eq(tracks.isPublished, false)),
  ]);
  return {
    tracks: trackRow[0]?.value ?? 0,
    albums: albumRow[0]?.value ?? 0,
    artists: artistRow[0]?.value ?? 0,
    playlists: playlistRow[0]?.value ?? 0,
    unpublished: unpublished[0]?.value ?? 0,
  };
}

export async function getPlaylistTrackCount(playlistId: string) {
  const rows = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(playlistTracks)
    .where(and(eq(playlistTracks.playlistId, playlistId)));
  return rows[0]?.value ?? 0;
}
