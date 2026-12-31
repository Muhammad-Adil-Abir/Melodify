import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, userRoles } from "@/db/schema";
import { createSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

type GoogleProfile = { email?: string; name?: string; picture?: string; email_verified?: boolean };

/** Completes the Google OAuth flow, then creates a normal Melodify session. */
export async function GET(request: Request) {
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  const failRedirect = (reason: string) => NextResponse.redirect(new URL(`/login?oauth=${reason}`, origin));

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const store = await cookies();
  const expectedState = store.get("melodify_oauth_state")?.value;
  store.delete("melodify_oauth_state");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return failRedirect("not-configured");
  if (!code || !state || !expectedState || state !== expectedState) return failRedirect("state-mismatch");

  try {
    const redirectUri = `${origin.replace(/\/$/, "")}/api/oauth/google/callback`;
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) return failRedirect("token-exchange-failed");
    const tokenJson = (await tokenResponse.json()) as { access_token?: string };
    if (!tokenJson.access_token) return failRedirect("token-exchange-failed");

    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileResponse.ok) return failRedirect("profile-fetch-failed");
    const googleProfile = (await profileResponse.json()) as GoogleProfile;
    const email = googleProfile.email?.toLowerCase();
    if (!email || googleProfile.email_verified === false) return failRedirect("email-unverified");

    const existing = await db
      .select({ id: profiles.id, isSuspended: profiles.isSuspended })
      .from(profiles)
      .where(eq(profiles.email, email))
      .limit(1);

    let userId = existing[0]?.id;
    if (userId && existing[0]?.isSuspended) return failRedirect("suspended");

    if (!userId) {
      const [created] = await db
        .insert(profiles)
        .values({
          email,
          displayName: googleProfile.name ?? email.split("@")[0],
          avatarUrl: googleProfile.picture ?? null,
          provider: "google",
          emailVerified: true,
        })
        .returning({ id: profiles.id });
      userId = created?.id;
    } else {
      await db
        .update(profiles)
        .set({ emailVerified: true, avatarUrl: googleProfile.picture ?? undefined, updatedAt: new Date() })
        .where(eq(profiles.id, userId));
    }

    if (!userId) return failRedirect("account-creation-failed");

    await db.insert(userRoles).values({ userId, role: "user" }).onConflictDoNothing();
    await createSession(userId);
    return NextResponse.redirect(new URL("/", origin));
  } catch (error) {
    console.error("[melodify:oauth]", error);
    return failRedirect("server-error");
  }
}
