/**
 * Idempotent database seeder.
 *
 *   npx tsx src/db/seed.ts          # apply demo catalog + demo accounts
 *   npx tsx src/db/seed.ts --force  # also refresh existing demo rows
 *
 * `seedDatabase()` is also called lazily by the home page loader so a fresh
 * deployment never shows an empty catalog.
 */
import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "./index";
import {
  albums,
  artists,
  followedArtists,
  likedSongs,
  playlistTracks,
  playlists,
  profiles,
  recentlyPlayed,
  tracks,
  userRoles,
} from "./schema";
import { demoAccounts, demoAlbums, demoArtists, demoPlaylists, demoTracks } from "./seed-data";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

/** Reads the duration of a PCM WAV file from its header. */
function wavDuration(path: string): number {
  if (!existsSync(path)) return 0;
  const buffer = readFileSync(path);
  if (buffer.length < 44) return 0;
  const byteRate = buffer.readUInt32LE(28);
  const dataSize = buffer.readUInt32LE(40);
  if (!byteRate) return 0;
  return Math.max(1, Math.round(dataSize / byteRate));
}

export type SeedOptions = { onlyIfEmpty?: boolean; silent?: boolean };

let inFlight: Promise<void> | null = null;

export async function seedDatabase(options: SeedOptions = {}): Promise<void> {
  if (inFlight) return inFlight;
  inFlight = runSeed(options).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function runSeed({ onlyIfEmpty = false, silent = false }: SeedOptions) {
  const log = (...args: unknown[]) => {
    if (!silent) console.log("[seed]", ...args);
  };

  if (onlyIfEmpty) {
    const existing = await db.select({ id: tracks.id }).from(tracks).limit(1);
    if (existing.length > 0) return;
  }

  // Serialize concurrent seeding attempts across processes.
  await db.execute(sql`select pg_advisory_lock(918273645)`);
  try {
    const audioDir = join(process.cwd(), "public", "audio");

    /* ----------------------------------------------------------- artists */
    const artistIds = new Map<string, string>();
    for (const artist of demoArtists) {
      const [row] = await db
        .insert(artists)
        .values(artist)
        .onConflictDoUpdate({
          target: artists.slug,
          set: {
            name: artist.name,
            genre: artist.genre,
            bio: artist.bio,
            imageUrl: artist.imageUrl,
            monthlyListeners: artist.monthlyListeners,
            updatedAt: new Date(),
          },
        })
        .returning({ id: artists.id });
      if (row) artistIds.set(artist.slug, row.id);
    }

    /* ------------------------------------------------------------ albums */
    const albumIds = new Map<string, string>();
    for (const album of demoAlbums) {
      const artistId = artistIds.get(album.artistSlug);
      if (!artistId) continue;
      const [row] = await db
        .insert(albums)
        .values({ ...album, artistId })
        .onConflictDoUpdate({
          target: albums.slug,
          set: {
            title: album.title,
            artistId,
            coverUrl: album.coverUrl,
            genre: album.genre,
            releaseYear: album.releaseYear,
            type: album.type,
            updatedAt: new Date(),
          },
        })
        .returning({ id: albums.id });
      if (row) albumIds.set(album.slug, row.id);
    }

    /* ------------------------------------------------------------ tracks */
    const trackIds = new Map<string, string>();
    for (const track of demoTracks) {
      const album = demoAlbums.find((a) => a.slug === track.albumSlug);
      if (!album) continue;
      const artistId = artistIds.get(album.artistSlug);
      const albumId = albumIds.get(album.slug);
      if (!artistId) continue;
      const durationSec = wavDuration(join(audioDir, `${track.slug}.wav`)) || 22;
      const [row] = await db
        .insert(tracks)
        .values({
          slug: track.slug,
          title: track.title,
          artistId,
          albumId: albumId ?? null,
          audioUrl: `/audio/${track.slug}.wav`,
          coverUrl: album.coverUrl,
          durationSec,
          genre: track.genre,
          trackNumber: track.trackNumber,
          isPublished: true,
          plays: track.plays,
        })
        .onConflictDoUpdate({
          target: tracks.slug,
          set: {
            title: track.title,
            artistId,
            albumId: albumId ?? null,
            audioUrl: `/audio/${track.slug}.wav`,
            coverUrl: album.coverUrl,
            durationSec,
            genre: track.genre,
            trackNumber: track.trackNumber,
            updatedAt: new Date(),
          },
        })
        .returning({ id: tracks.id });
      if (row) trackIds.set(track.slug, row.id);
    }
    log(`${artistIds.size} artists, ${albumIds.size} albums, ${trackIds.size} tracks`);

    /* ------------------------------------------------------------- users */
    const userIds = new Map<string, string>();
<<<<<<< HEAD
    for (const account of process.env.NODE_ENV === "production" ? [] : demoAccounts) {
=======
    for (const account of demoAccounts) {
>>>>>>> f54242eb078b69febe18c8c16c2cf64c7405b954
      const [created] = await db
        .insert(profiles)
        .values({
          email: account.email,
          passwordHash: hashPassword(account.password),
          displayName: account.displayName,
          emailVerified: true,
          bio: account.role === "admin" ? "Melodify curator and platform administrator." : "Collects late-night synths and lo-fi loops.",
        })
        .onConflictDoNothing({ target: profiles.email })
        .returning({ id: profiles.id });
      const userId =
        created?.id ??
        (await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, account.email)).limit(1))[0]?.id;
      if (!userId) continue;
      userIds.set(account.email, userId);
      await db
        .insert(userRoles)
        .values({ userId, role: account.role })
        .onConflictDoUpdate({ target: userRoles.userId, set: { role: account.role } });
    }

    /* --------------------------------------------------------- playlists */
    const adminId = userIds.get("admin@melodify.app");
    if (adminId) {
      for (const playlist of demoPlaylists) {
        const existing = await db
          .select({ id: playlists.id })
          .from(playlists)
          .where(sql`${playlists.userId} = ${adminId} and ${playlists.title} = ${playlist.title}`)
          .limit(1);
        let playlistId = existing[0]?.id;
        if (!playlistId) {
          const [created] = await db
            .insert(playlists)
            .values({
              userId: adminId,
              title: playlist.title,
              description: playlist.description,
              isPublic: playlist.isPublic,
            })
            .returning({ id: playlists.id });
          playlistId = created?.id;
        }
        if (!playlistId) continue;
        let position = 0;
        for (const slug of playlist.trackSlugs) {
          const trackId = trackIds.get(slug);
          if (!trackId) continue;
          await db
            .insert(playlistTracks)
            .values({ playlistId, trackId, position: position++ })
            .onConflictDoNothing();
        }
      }
      // The demo listener gets editorial playlists saved as well.
      const demoId = userIds.get("demo@melodify.app");
      if (demoId) {
        for (const slug of ["neon-tide", "gravity-loops", "velvet-frequencies", "rainy-rooftop", "solar-ritual", "paper-skies"]) {
          const trackId = trackIds.get(slug);
          if (trackId) await db.insert(likedSongs).values({ userId: demoId, trackId }).onConflictDoNothing();
        }
        for (const slug of ["nova-waves", "echo-vantage", "vela-grey"]) {
          const artistId = artistIds.get(slug);
          if (artistId) await db.insert(followedArtists).values({ userId: demoId, artistId }).onConflictDoNothing();
        }
        const recent = await db.select({ id: recentlyPlayed.id }).from(recentlyPlayed).where(eq(recentlyPlayed.userId, demoId)).limit(1);
        if (recent.length === 0) {
          for (const slug of ["gravity-loops", "neon-tide", "midnight-bloom", "velvet-frequencies", "solar-ritual"]) {
            const trackId = trackIds.get(slug);
            if (trackId) await db.insert(recentlyPlayed).values({ userId: demoId, trackId });
          }
        }
      }
    }
    log(`users: ${userIds.size}, playlists: ${demoPlaylists.length}`);
  } finally {
    await db.execute(sql`select pg_advisory_unlock(918273645)`);
  }
}

const invokedDirectly = Boolean(process.argv[1] && /seed\.(ts|mts|js|mjs)$/.test(process.argv[1]));

if (invokedDirectly) {
  seedDatabase({ onlyIfEmpty: process.argv.includes("--if-empty") })
    .then(() => {
      console.log("[seed] complete");
    })
    .catch((error) => {
      console.error("[seed] failed", error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
