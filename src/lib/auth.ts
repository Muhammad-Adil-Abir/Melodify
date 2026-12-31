import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { authTokens, profiles, sessions, userRoles } from "@/db/schema";
import { SESSION_COOKIE, SESSION_DAYS } from "@/constants";
import type { SessionUser } from "@/types";

/* ------------------------------------------------------------- credentials */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [scheme, salt, key] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function createToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/* ---------------------------------------------------------------- sessions */

export async function createSession(userId: string): Promise<string> {
  const token = createToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ userId, tokenHash: hashToken(token), expiresAt });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  store.delete(SESSION_COOKIE);
}

const USER_COLUMNS = {
  id: profiles.id,
  email: profiles.email,
  displayName: profiles.displayName,
  avatarUrl: profiles.avatarUrl,
  bio: profiles.bio,
  emailVerified: profiles.emailVerified,
  isSuspended: profiles.isSuspended,
  provider: profiles.provider,
  createdAt: profiles.createdAt,
  role: userRoles.role,
};

/** Resolves the signed-in user for the current request (cached per request). */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db
    .select(USER_COLUMNS)
    .from(sessions)
    .innerJoin(profiles, eq(profiles.id, sessions.userId))
    .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    avatarUrl: row.avatarUrl,
    bio: row.bio,
    role: row.role === "admin" ? "admin" : "user",
    emailVerified: row.emailVerified,
    isSuspended: row.isSuspended,
    provider: row.provider,
    createdAt: row.createdAt?.toISOString(),
  };
});

/* ------------------------------------------------------------------ guards */

/** Page guard: redirects guests to the login screen. */
export async function requireUser(nextPath?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.isSuspended) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}

/** Page guard: only administrators may continue. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/?forbidden=admin");
  return user;
}

/* -------------------------------------------------------------- auth tokens */

export async function issueAuthToken(userId: string, type: "email_verification" | "password_reset", ttlMinutes: number) {
  const token = createToken();
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
  await db.insert(authTokens).values({ userId, type, tokenHash: hashToken(token), expiresAt });
  return token;
}

export async function consumeAuthToken(token: string, type: "email_verification" | "password_reset") {
  const rows = await db
    .select()
    .from(authTokens)
    .where(and(eq(authTokens.tokenHash, hashToken(token)), eq(authTokens.type, type)))
    .limit(1);
  const record = rows[0];
  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) return null;
  await db.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, record.id));
  return record;
}
