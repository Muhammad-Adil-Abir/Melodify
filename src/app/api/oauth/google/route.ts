import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Starts the Google OAuth 2.0 authorization-code flow. */
export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?oauth=not-configured", origin));
  }

  const state = createToken();
  const store = await cookies();
  store.set("melodify_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  const redirectUri = `${origin.replace(/\/$/, "")}/api/oauth/google/callback`;
  const authorizeUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", "openid email profile");
  authorizeUrl.searchParams.set("state", state);
  authorizeUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(authorizeUrl);
}
