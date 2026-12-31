/**
 * Melodify database schema (PostgreSQL / Drizzle ORM).
 *
 * Mirrors the SQL in `supabase/migrations/0001_init.sql`, including UUID primary
 * keys, foreign keys, unique constraints, and indexes used by the app.
 */
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const appRole = pgEnum("app_role", ["user", "admin"]);
export const albumType = pgEnum("album_type", ["album", "single", "ep"]);
export const authTokenType = pgEnum("auth_token_type", ["email_verification", "password_reset"]);

const now = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updated = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

/* ------------------------------------------------------------------ identity */

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    passwordHash: text("password_hash"),
    displayName: text("display_name").notNull(),
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    provider: text("provider").default("credentials").notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    isSuspended: boolean("is_suspended").default(false).notNull(),
    createdAt: now(),
    updatedAt: updated(),
  },
  (t) => [uniqueIndex("profiles_email_unique").on(t.email)],
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: appRole("role").default("user").notNull(),
    createdAt: now(),
  },
  (t) => [uniqueIndex("user_roles_user_id_unique").on(t.userId)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: now(),
  },
  (t) => [uniqueIndex("sessions_token_hash_unique").on(t.tokenHash), index("sessions_user_idx").on(t.userId)],
);

export const authTokens = pgTable(
  "auth_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    type: authTokenType("type").notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: now(),
  },
  (t) => [uniqueIndex("auth_tokens_token_hash_unique").on(t.tokenHash), index("auth_tokens_user_idx").on(t.userId)],
);

/* ------------------------------------------------------------------- catalog */

export const artists = pgTable(
  "artists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    bio: text("bio"),
    imageUrl: text("image_url"),
    genre: text("genre"),
    monthlyListeners: integer("monthly_listeners").default(0).notNull(),
    createdAt: now(),
    updatedAt: updated(),
  },
  (t) => [uniqueIndex("artists_slug_unique").on(t.slug)],
);

export const albums = pgTable(
  "albums",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    artistId: uuid("artist_id")
      .notNull()
      .references(() => artists.id, { onDelete: "cascade" }),
    coverUrl: text("cover_url"),
    genre: text("genre"),
    releaseYear: integer("release_year"),
    type: albumType("type").default("album").notNull(),
    createdAt: now(),
    updatedAt: updated(),
  },
  (t) => [
    uniqueIndex("albums_slug_unique").on(t.slug),
    index("albums_artist_idx").on(t.artistId),
    index("albums_release_idx").on(t.releaseYear),
  ],
);

export const tracks = pgTable(
  "tracks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    artistId: uuid("artist_id")
      .notNull()
      .references(() => artists.id, { onDelete: "cascade" }),
    albumId: uuid("album_id").references(() => albums.id, { onDelete: "set null" }),
    audioUrl: text("audio_url").notNull(),
    coverUrl: text("cover_url"),
    durationSec: integer("duration_sec").default(0).notNull(),
    genre: text("genre"),
    trackNumber: integer("track_number").default(1).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    plays: integer("plays").default(0).notNull(),
    createdAt: now(),
    updatedAt: updated(),
  },
  (t) => [
    uniqueIndex("tracks_slug_unique").on(t.slug),
    index("tracks_artist_idx").on(t.artistId),
    index("tracks_album_idx").on(t.albumId),
    index("tracks_genre_idx").on(t.genre),
    index("tracks_published_idx").on(t.isPublished),
  ],
);

/* ------------------------------------------------------------------ playlists */

export const playlists = pgTable(
  "playlists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    coverUrl: text("cover_url"),
    isPublic: boolean("is_public").default(true).notNull(),
    createdAt: now(),
    updatedAt: updated(),
  },
  (t) => [index("playlists_user_idx").on(t.userId), index("playlists_public_idx").on(t.isPublic)],
);

export const playlistTracks = pgTable(
  "playlist_tracks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    playlistId: uuid("playlist_id")
      .notNull()
      .references(() => playlists.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "cascade" }),
    position: integer("position").default(0).notNull(),
    addedAt: timestamp("added_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("playlist_tracks_unique").on(t.playlistId, t.trackId),
    index("playlist_tracks_position_idx").on(t.playlistId, t.position),
  ],
);

/* --------------------------------------------------------------- library data */

export const likedSongs = pgTable(
  "liked_songs",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "cascade" }),
    createdAt: now(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.trackId] }), index("liked_songs_user_idx").on(t.userId)],
);

export const likedAlbums = pgTable(
  "liked_albums",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    albumId: uuid("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    createdAt: now(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.albumId] })],
);

export const likedPlaylists = pgTable(
  "liked_playlists",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    playlistId: uuid("playlist_id")
      .notNull()
      .references(() => playlists.id, { onDelete: "cascade" }),
    createdAt: now(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.playlistId] })],
);

export const followedArtists = pgTable(
  "followed_artists",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    artistId: uuid("artist_id")
      .notNull()
      .references(() => artists.id, { onDelete: "cascade" }),
    createdAt: now(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.artistId] })],
);

export const recentlyPlayed = pgTable(
  "recently_played",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "cascade" }),
    playedAt: timestamp("played_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("recently_played_user_idx").on(t.userId, t.playedAt)],
);

export const listeningHistory = pgTable(
  "listening_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    trackId: uuid("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "cascade" }),
    msPlayed: integer("ms_played").default(0).notNull(),
    playedAt: timestamp("played_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("listening_history_user_idx").on(t.userId, t.playedAt)],
);

export const searchHistory = pgTable(
  "search_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    query: text("query").notNull(),
    createdAt: now(),
  },
  (t) => [uniqueIndex("search_history_unique").on(t.userId, t.query)],
);

export type Profile = typeof profiles.$inferSelect;
export type Artist = typeof artists.$inferSelect;
export type Album = typeof albums.$inferSelect;
export type Track = typeof tracks.$inferSelect;
export type Playlist = typeof playlists.$inferSelect;
export type AppRole = (typeof appRole.enumValues)[number];
