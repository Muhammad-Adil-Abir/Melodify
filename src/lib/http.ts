import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getSessionUser } from "@/lib/auth";
import type { SessionUser } from "@/types";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

/** Parses and validates a JSON body, returning a 422 response on invalid input. */
export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<{ data: T } | { response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { response: fail("Request body must be valid JSON.", 400) };
  }
  try {
    return { data: schema.parse(raw) };
  } catch (error) {
    if (error instanceof ZodError) {
      const first = error.issues[0];
      return { response: fail(first ? `${first.path.join(".") || "body"}: ${first.message}` : "Invalid input", 422, { issues: error.issues }) };
    }
    return { response: fail("Invalid input", 422) };
  }
}

type AuthResult = { user: SessionUser } | { response: NextResponse };

/** Server-side authorization for API routes — never trust the client. */
export async function requireApiUser(): Promise<AuthResult> {
  const user = await getSessionUser();
  if (!user) return { response: fail("You must be signed in to do that.", 401) };
  if (user.isSuspended) return { response: fail("This account has been suspended.", 403) };
  return { user };
}

export async function requireApiAdmin(): Promise<AuthResult> {
  const result = await requireApiUser();
  if ("response" in result) return result;
  if (result.user.role !== "admin") return { response: fail("Administrator access is required.", 403) };
  return result;
}

export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    return fail(error.issues[0]?.message ?? "Invalid input", 422);
  }
  const message = error instanceof Error ? error.message : "Unexpected server error";
  if (/duplicate key|unique/i.test(message)) return fail("That record already exists.", 409);
  console.error("[melodify:api]", error);
  return fail("Something went wrong on our end. Please try again.", 500);
}
