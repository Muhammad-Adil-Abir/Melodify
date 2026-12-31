import { eq } from "drizzle-orm";
import { db } from "@/db";
import { albums, artists, tracks } from "@/db/schema";
import { slugify } from "@/lib/utils";

/** Builds a URL-safe slug, appending a short suffix when the base is taken. */
export async function uniqueSlug(kind: "track" | "album" | "artist", title: string): Promise<string> {
  const base = slugify(title) || kind;
  const suffix = () => Math.random().toString(36).slice(2, 6);

  if (kind === "track") {
    const existing = await db.select({ id: tracks.id }).from(tracks).where(eq(tracks.slug, base)).limit(1);
    return existing.length === 0 ? base : `${base}-${suffix()}`;
  }
  if (kind === "album") {
    const existing = await db.select({ id: albums.id }).from(albums).where(eq(albums.slug, base)).limit(1);
    return existing.length === 0 ? base : `${base}-${suffix()}`;
  }
  const existing = await db.select({ id: artists.id }).from(artists).where(eq(artists.slug, base)).limit(1);
  return existing.length === 0 ? base : `${base}-${suffix()}`;
}
