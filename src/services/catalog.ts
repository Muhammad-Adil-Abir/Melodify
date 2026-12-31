import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  albums,
  artists,
  followedArtists,
  likedAlbums,
  likedPlaylists,
  likedSongs,
  playlistTracks,
  playlists,
  profiles,
  recentlyPlayed,
  tracks,
  userRoles,
} from "@/db/schema";
import type { AlbumDTO, ArtistDTO, HomeSection, PlaylistDTO, SearchResults, TrackDTO } from "@/types";

type TrackRow = {
  id: string;
  title: string;
  slug: string;
  audioUrl: string;
  coverUrl: string | null;
  durationSec: number;
  genre: string | null;
  plays: number;
  isPublished: boolean;
  artistId: string;
  artistName: string;
  albumId: string | null;
  albumTitle: string | null;
  albumCover: string | null;
};

export const trackSelect = {
  id: tracks.id,
  title: tracks.title,
  slug: tracks.slug,
  audioUrl: tracks.audioUrl,
  coverUrl: tracks.coverUrl,
  durationSec: tracks.durationSec,
  genre: tracks.genre,
  plays: tracks.plays,
  isPublished: tracks.isPublished,
  artistId: tracks.artistId,
  artistName: artists.name,
  albumId: albums.id,
  albumTitle: albums.title,
  albumCover: albums.coverUrl,
};

export function mapTrack(row: TrackRow): TrackDTO {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    audioUrl: row.audioUrl,
    coverUrl: row.coverUrl ?? row.albumCover ?? null,
    durationSec: row.durationSec,
    genre: row.genre,
    plays: row.plays,
    isPublished: row.isPublished,
    artistId: row.artistId,
    artistName: row.artistName,
    albumId: row.albumId,
    albumTitle: row.albumTitle,
  };
}

const albumTrackCount = sql<number>`(select count(*)::int from ${tracks} where ${tracks.albumId} = ${albums.id} and ${tracks.isPublished} = true)`;
const albumPlays = sql<number>`(select coalesce(sum(${tracks.plays}), 0)::int from ${tracks} where ${tracks.albumId} = ${albums.id})`;
const playlistTrackCount = sql<number>`(select count(*)::int from ${playlistTracks} where ${playlistTracks.playlistId} = ${playlists.id})`;
const playlistLikes = sql<number>`(select count(*)::int from ${likedPlaylists} where ${likedPlaylists.playlistId} = ${playlists.id})`;

const albumSelect = {
  id: albums.id,
  title: albums.title,
  slug: albums.slug,
  coverUrl: albums.coverUrl,
  releaseYear: albums.releaseYear,
  genre: albums.genre,
  type: albums.type,
  artistId: albums.artistId,
  artistName: artists.name,
  trackCount: albumTrackCount,
};

const artistSelect = {
  id: artists.id,
  name: artists.name,
  slug: artists.slug,
  bio: artists.bio,
  imageUrl: artists.imageUrl,
  genre: artists.genre,
  monthlyListeners: artists.monthlyListeners,
};

function publishedTracks() {
  return db
    .select(trackSelect)
    .from(tracks)
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId));
}

/* ------------------------------------------------------------------ catalog */

export async function getTracks(options: {
  limit?: number;
  offset?: number;
  genre?: string;
  artistId?: string;
  albumId?: string;
  query?: string;
} = {}): Promise<TrackDTO[]> {
  const { limit = 24, offset = 0, genre, artistId, albumId, query } = options;
  const filters = [eq(tracks.isPublished, true)];
  if (genre) filters.push(eq(tracks.genre, genre));
  if (artistId) filters.push(eq(tracks.artistId, artistId));
  if (albumId) filters.push(eq(tracks.albumId, albumId));
  if (query) filters.push(or(ilike(tracks.title, `%${query}%`), ilike(artists.name, `%${query}%`))!);

  const rows = await publishedTracks()
    .where(and(...filters))
    .orderBy(desc(tracks.plays))
    .limit(limit)
    .offset(offset);
  return rows.map(mapTrack);
}

export async function getTrackById(id: string): Promise<TrackDTO | null> {
  const rows = await publishedTracks().where(eq(tracks.id, id)).limit(1);
  return rows[0] ? mapTrack(rows[0]) : null;
}

export async function getAlbums(options: { limit?: number; artistId?: string; query?: string; sort?: "popular" | "recent" } = {}): Promise<AlbumDTO[]> {
  const { limit = 12, artistId, query, sort = "popular" } = options;
  const filters = [];
  if (artistId) filters.push(eq(albums.artistId, artistId));
  if (query) filters.push(ilike(albums.title, `%${query}%`));

  const rows = await db
    .select(albumSelect)
    .from(albums)
    .innerJoin(artists, eq(artists.id, albums.artistId))
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(sort === "recent" ? desc(albums.createdAt) : desc(albumPlays), desc(albums.releaseYear))
    .limit(limit);
  return rows;
}

export async function getArtists(options: { limit?: number; query?: string } = {}): Promise<ArtistDTO[]> {
  const { limit = 12, query } = options;
  const rows = await db
    .select(artistSelect)
    .from(artists)
    .where(query ? or(ilike(artists.name, `%${query}%`), ilike(artists.genre, `%${query}%`)) : undefined)
    .orderBy(desc(artists.monthlyListeners))
    .limit(limit);
  return rows;
}

export async function getPublicPlaylists(options: { limit?: number; query?: string; editorialOnly?: boolean } = {}): Promise<PlaylistDTO[]> {
  const { limit = 12, query, editorialOnly = false } = options;
  const filters = [eq(playlists.isPublic, true)];
  if (query) filters.push(ilike(playlists.title, `%${query}%`));

  const base = db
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
    .innerJoin(profiles, eq(profiles.id, playlists.userId));

  const rows = editorialOnly
    ? await base
        .innerJoin(userRoles, eq(userRoles.userId, playlists.userId))
        .where(and(...filters, eq(userRoles.role, "admin")))
        .orderBy(desc(playlists.createdAt))
        .limit(limit)
    : await base.where(and(...filters)).orderBy(desc(playlists.updatedAt)).limit(limit);

  return rows.map((row) => ({ ...row, createdAt: row.createdAt?.toISOString() }));
}

/* --------------------------------------------------------------- detail pages */

export async function getAlbumDetail(id: string, viewerId: string | null) {
  const [album] = await db
    .select(albumSelect)
    .from(albums)
    .innerJoin(artists, eq(artists.id, albums.artistId))
    .where(eq(albums.id, id))
    .limit(1);
  if (!album) return null;

  const albumTracks = await db
    .select(trackSelect)
    .from(tracks)
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(and(eq(tracks.albumId, id), eq(tracks.isPublished, true)))
    .orderBy(tracks.trackNumber);

  let liked = false;
  if (viewerId) {
    const rows = await db
      .select({ albumId: likedAlbums.albumId })
      .from(likedAlbums)
      .where(and(eq(likedAlbums.userId, viewerId), eq(likedAlbums.albumId, id)))
      .limit(1);
    liked = rows.length > 0;
  }

  const mapped = albumTracks.map(mapTrack);
  return {
    album: album as AlbumDTO,
    tracks: mapped,
    liked,
    totalSeconds: mapped.reduce((sum, track) => sum + track.durationSec, 0),
  };
}

export async function getArtistDetail(id: string, viewerId: string | null) {
  const [artist] = await db
    .select({
      ...artistSelect,
      followers: sql<number>`(select count(*)::int from ${followedArtists} where ${followedArtists.artistId} = ${artists.id})`,
    })
    .from(artists)
    .where(eq(artists.id, id))
    .limit(1);
  if (!artist) return null;

  const [topTracks, discography, singles] = await Promise.all([
    getTracks({ artistId: id, limit: 8 }),
    getAlbums({ artistId: id, limit: 24, sort: "recent" }),
    getTracks({ artistId: id, limit: 8 }),
  ]);

  let isFollowing = false;
  if (viewerId) {
    const rows = await db
      .select({ artistId: followedArtists.artistId })
      .from(followedArtists)
      .where(and(eq(followedArtists.userId, viewerId), eq(followedArtists.artistId, id)))
      .limit(1);
    isFollowing = rows.length > 0;
  }

  return {
    artist: { ...artist, isFollowing } as ArtistDTO,
    topTracks,
    albums: discography.filter((album) => album.type !== "single"),
    singles: discography.filter((album) => album.type === "single").concat(singles.length > 0 ? [] : []),
  };
}

export async function getPlaylistDetail(id: string, viewerId: string | null) {
  const [playlist] = await db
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
      updatedAt: playlists.updatedAt,
    })
    .from(playlists)
    .innerJoin(profiles, eq(profiles.id, playlists.userId))
    .where(eq(playlists.id, id))
    .limit(1);
  if (!playlist) return null;

  const rows = await db
    .select({ ...trackSelect, position: playlistTracks.position, entryId: playlistTracks.id })
    .from(playlistTracks)
    .innerJoin(tracks, eq(tracks.id, playlistTracks.trackId))
    .innerJoin(artists, eq(artists.id, tracks.artistId))
    .leftJoin(albums, eq(albums.id, tracks.albumId))
    .where(eq(playlistTracks.playlistId, id))
    .orderBy(playlistTracks.position);

  const playlistTracksMapped = rows.map(mapTrack);
  const isOwner = viewerId === playlist.userId;
  if (!playlist.isPublic && !isOwner) return null;

  let liked = false;
  if (viewerId) {
    const likedRows = await db
      .select({ playlistId: likedPlaylists.playlistId })
      .from(likedPlaylists)
      .where(and(eq(likedPlaylists.userId, viewerId), eq(likedPlaylists.playlistId, id)))
      .limit(1);
    liked = likedRows.length > 0;
  }

  return {
    playlist: { ...playlist, createdAt: playlist.createdAt?.toISOString() } as PlaylistDTO,
    tracks: playlistTracksMapped,
    entryIds: rows.map((row) => row.entryId),
    liked,
    isOwner,
    totalSeconds: playlistTracksMapped.reduce((sum, track) => sum + track.durationSec, 0),
  };
}

/* -------------------------------------------------------------------- search */

export async function searchCatalog(query: string, limitPerType = 8): Promise<SearchResults> {
  const q = query.trim();
  if (!q) return { tracks: [], albums: [], artists: [], playlists: [] };
  const like = `%${q}%`;

  const [trackRows, albumRows, artistRows, playlistRows] = await Promise.all([
    publishedTracks()
      .where(and(eq(tracks.isPublished, true), or(ilike(tracks.title, like), ilike(artists.name, like), ilike(tracks.genre, like))!))
      .orderBy(desc(tracks.plays))
      .limit(limitPerType),
    db
      .select(albumSelect)
      .from(albums)
      .innerJoin(artists, eq(artists.id, albums.artistId))
      .where(or(ilike(albums.title, like), ilike(artists.name, like)))
      .orderBy(desc(albumPlays))
      .limit(limitPerType),
    db
      .select(artistSelect)
      .from(artists)
      .where(or(ilike(artists.name, like), ilike(artists.genre, like)))
      .orderBy(desc(artists.monthlyListeners))
      .limit(limitPerType),
    getPublicPlaylists({ limit: limitPerType, query: q }),
  ]);

  return { tracks: trackRows.map(mapTrack), albums: albumRows, artists: artistRows, playlists: playlistRows };
}

/* ----------------------------------------------------------------- home page */

export async function getRecentlyPlayed(userId: string, limit = 8): Promise<TrackDTO[]> {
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

async function getPreferredGenre(userId: string): Promise<string | null> {
  const liked = await db
    .select({ genre: tracks.genre, total: sql<number>`count(*)::int` })
    .from(likedSongs)
    .innerJoin(tracks, eq(tracks.id, likedSongs.trackId))
    .where(eq(likedSongs.userId, userId))
    .groupBy(tracks.genre)
    .orderBy(desc(sql`count(*)`))
    .limit(1);
  if (liked[0]?.genre) return liked[0].genre;

  const recent = await db
    .select({ genre: tracks.genre, total: sql<number>`count(*)::int` })
    .from(recentlyPlayed)
    .innerJoin(tracks, eq(tracks.id, recentlyPlayed.trackId))
    .where(eq(recentlyPlayed.userId, userId))
    .groupBy(tracks.genre)
    .orderBy(desc(sql`count(*)`))
    .limit(1);
  return recent[0]?.genre ?? null;
}

export async function getHomeData(userId: string | null) {
  const [trending, popularAlbums, popularArtists, newReleases, featured, recent] = await Promise.all([
    getTracks({ limit: 8 }),
    getAlbums({ limit: 8, sort: "popular" }),
    getArtists({ limit: 8 }),
    getAlbums({ limit: 8, sort: "recent" }),
    getPublicPlaylists({ limit: 8, editorialOnly: true }),
    userId ? getRecentlyPlayed(userId, 8) : Promise.resolve([] as TrackDTO[]),
  ]);

  let madeForYou: TrackDTO[] = [];
  if (userId) {
    const genre = await getPreferredGenre(userId);
    madeForYou = genre ? await getTracks({ genre, limit: 8 }) : await getTracks({ limit: 8, offset: 4 });
  } else {
    madeForYou = await getTracks({ limit: 8, offset: 3 });
  }

  // Fall back to whatever public playlists exist when no editorial ones are seeded.
  const featuredPlaylists = featured.length > 0 ? featured : await getPublicPlaylists({ limit: 8 });

  const sections: HomeSection<TrackDTO>[] = [
    { key: "trending", title: "Trending now", subtitle: "What the community is playing most", items: trending },
    { key: "made-for-you", title: userId ? "Made for you" : "Fresh picks", subtitle: userId ? "Tuned to your taste" : "A little of everything", items: madeForYou },
  ];

  return {
    greetingName: null as string | null,
    sections,
    popularAlbums,
    popularArtists,
    newReleases,
    featuredPlaylists,
    recentlyPlayed: recent,
    genres: [...new Set(popularArtists.map((artist) => artist.genre).filter(Boolean))] as string[],
  };
}

export type HomeData = Awaited<ReturnType<typeof getHomeData>>;

/** Lightweight suggestion payload used by the debounced search box. */
export async function getSearchSuggestions(query: string) {
  const q = query.trim();
  if (q.length < 1) return { tracks: [] as { id: string; title: string; artistName: string }[], artists: [] as { id: string; name: string }[], albums: [] as { id: string; title: string }[] };
  const like = `%${q}%`;
  const [songRows, artistRows, albumRows] = await Promise.all([
    db
      .select({ id: tracks.id, title: tracks.title, artistName: artists.name })
      .from(tracks)
      .innerJoin(artists, eq(artists.id, tracks.artistId))
      .where(and(eq(tracks.isPublished, true), or(ilike(tracks.title, like), ilike(artists.name, like))!))
      .orderBy(desc(tracks.plays))
      .limit(5),
    db.select({ id: artists.id, name: artists.name }).from(artists).where(ilike(artists.name, like)).limit(4),
    db.select({ id: albums.id, title: albums.title }).from(albums).where(ilike(albums.title, like)).limit(4),
  ]);
  return { tracks: songRows, artists: artistRows, albums: albumRows };
}
