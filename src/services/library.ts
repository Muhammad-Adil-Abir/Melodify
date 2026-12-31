import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  albums,
  artists,
  followedArtists,
  likedAlbums,
  likedPlaylists,
  likedSongs,
  listeningHistory,
  playlistTracks,
  playlists,
  profiles,
  recentlyPlayed,
  searchHistory,
  tracks,
} from "@/db/schema";
import { mapTrack, trackSelect } from "@/services/catalog";
import type { AlbumDTO, ArtistDTO, PlaylistDTO, TrackDTO } from "@/types";

const playlistTrackCount = sql<number>`(select count(*)::int from ${playlistTracks} where ${playlistTracks.playlistId} = ${playlists.id})`;
const playlistLikes = sql<number>`(select count(*)::int from ${likedPlaylists} where ${likedPlaylists.playlistId} = ${playlists.id})`;

export async function getLikedSongIds(userId: string | null): Promise<string[]> {
  if (!userId) return [];
  const rows = await db.select({ trackId: likedSongs.trackId }).from(likedSongs).where(eq(likedSongs.userId, userId));
  return rows.map((row) => row.trackId);
}

export async function getLikedSongs(userId: string): Promise<TrackDTO[]> {
  const rows = await db
    .select({ ...trackSelect, likedAt: likedSongs.createdAt })
    .from(likedSongs)
    .innerJoin(tracks, eq(tracks.id, likedSongs.trackId))
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(eq(likedSongs.userId, userId))
    .orderBy(desc(likedSongs.createdAt));
  return rows.map(mapTrack);
}

export async function getLikedAlbums(userId: string): Promise<AlbumDTO[]> {
  const rows = await db
    .select({
      id: albums.id,
      title: albums.title,
      slug: albums.slug,
      coverUrl: albums.coverUrl,
      releaseYear: albums.releaseYear,
      genre: albums.genre,
      type: albums.type,
      artistId: albums.artistId,
      artistName: artists.name,
    })
    .from(likedAlbums)
    .innerJoin(albums, eq(albums.id, likedAlbums.albumId))
    .innerJoin(artists, eq(artists.id, albums.artistId))
    .where(eq(likedAlbums.userId, userId))
    .orderBy(desc(likedAlbums.createdAt));
  return rows;
}

export async function getFollowedArtists(userId: string): Promise<ArtistDTO[]> {
  const rows = await db
    .select({
      id: artists.id,
      name: artists.name,
      slug: artists.slug,
      bio: artists.bio,
      imageUrl: artists.imageUrl,
      genre: artists.genre,
      monthlyListeners: artists.monthlyListeners,
    })
    .from(followedArtists)
    .innerJoin(artists, eq(artists.id, followedArtists.artistId))
    .where(eq(followedArtists.userId, userId))
    .orderBy(desc(followedArtists.createdAt));
  return rows.map((row) => ({ ...row, isFollowing: true }));
}

export async function getUserPlaylists(userId: string): Promise<PlaylistDTO[]> {
  const rows = await db
    .select({
      id: playlists.id,
      title: playlists.title,
      description: playlists.description,
      coverUrl: playlists.coverUrl,
      isPublic: playlists.isPublic,
      userId: playlists.userId,
      ownerName: profiles.displayName,
      trackCount: playlistTrackCount,
      likes: playlistLikes,
      createdAt: playlists.createdAt,
    })
    .from(playlists)
    .innerJoin(profiles, eq(profiles.id, playlists.userId))
    .where(eq(playlists.userId, userId))
    .orderBy(desc(playlists.updatedAt));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt?.toISOString() }));
}

export async function getRecentlyPlayed(userId: string, limit = 12): Promise<TrackDTO[]> {
  const rows = await db
    .select({ ...trackSelect, playedAt: sql<string>`max(${recentlyPlayed.playedAt})`.as("played_at") })
    .from(recentlyPlayed)
    .innerJoin(tracks, eq(tracks.id, recentlyPlayed.trackId))
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(and(eq(recentlyPlayed.userId, userId), eq(tracks.isPublished, true)))
    .groupBy(tracks.id, artists.id, albums.id)
    .orderBy(desc(sql`max(${recentlyPlayed.playedAt})`))
    .limit(limit);
  return rows.map(mapTrack);
}

export async function getListeningHistory(userId: string, limit = 30) {
  const rows = await db
    .select({
      id: listeningHistory.id,
      playedAt: listeningHistory.playedAt,
      msPlayed: listeningHistory.msPlayed,
      trackId: tracks.id,
      title: tracks.title,
      artistName: artists.name,
      coverUrl: tracks.coverUrl,
      albumCover: albums.coverUrl,
    })
    .from(listeningHistory)
    .innerJoin(tracks, eq(tracks.id, listeningHistory.trackId))
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(eq(listeningHistory.userId, userId))
    .orderBy(desc(listeningHistory.playedAt))
    .limit(limit);
  return rows.map((row) => ({
    id: row.id,
    playedAt: row.playedAt.toISOString(),
    msPlayed: row.msPlayed,
    trackId: row.trackId,
    title: row.title,
    artistName: row.artistName,
    coverUrl: row.coverUrl ?? row.albumCover ?? null,
  }));
}

export async function getLibraryData(userId: string) {
  const [likedSongs, likedAlbums, followedArtists, playlists, recent, history, totals] = await Promise.all([
    getLikedSongs(userId),
    getLikedAlbums(userId),
    getFollowedArtists(userId),
    getUserPlaylists(userId),
    getRecentlyPlayed(userId, 10),
    getListeningHistory(userId, 20),
    db
      .select({ plays: sql<number>`count(*)::int`, ms: sql<number>`coalesce(sum(${listeningHistory.msPlayed}),0)::int` })
      .from(listeningHistory)
      .where(eq(listeningHistory.userId, userId)),
  ]);

  return {
    likedSongs,
    likedAlbums,
    followedArtists,
    playlists,
    recentlyPlayed: recent,
    history,
    stats: {
      plays: totals[0]?.plays ?? 0,
      msPlayed: totals[0]?.ms ?? 0,
      likedCount: likedSongs.length,
      playlistCount: playlists.length,
    },
  };
}

export type LibraryData = Awaited<ReturnType<typeof getLibraryData>>;

/** Records a play: appends to listening history, refreshes "recently played" and bumps the play counter. */
export async function recordPlay(userId: string, trackId: string, msPlayed = 0): Promise<boolean> {
  const existing = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.id, trackId)).limit(1);
  if (existing.length === 0) return false;

  await db.insert(listeningHistory).values({ userId, trackId, msPlayed });
  await db.delete(recentlyPlayed).where(and(eq(recentlyPlayed.userId, userId), eq(recentlyPlayed.trackId, trackId)));
  await db.insert(recentlyPlayed).values({ userId, trackId });
  await db
    .update(tracks)
    .set({ plays: sql`${tracks.plays} + 1` })
    .where(eq(tracks.id, trackId));
  return true;
}

export async function getOwnedPlaylist(playlistId: string) {
  const rows = await db.select().from(playlists).where(eq(playlists.id, playlistId)).limit(1);
  return rows[0] ?? null;
}

export async function getSearchHistory(userId: string, limit = 8) {
  const rows = await db
    .select({ id: searchHistory.id, query: searchHistory.query, createdAt: searchHistory.createdAt })
    .from(searchHistory)
    .where(eq(searchHistory.userId, userId))
    .orderBy(desc(searchHistory.createdAt))
    .limit(limit);
  return rows.map((row) => ({ id: row.id, query: row.query }));
}
