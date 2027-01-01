import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, sessions, userRoles } from "@/db/schema";
import {
  consumeAuthToken,
  createSession,
  destroySession,
  getSessionUser,
  hashPassword,
  issueAuthToken,
  verifyPassword,
} from "@/lib/auth";
import { fail, handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { appUrl, sendMail } from "@/lib/mail";
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, tokenSchema } from "@/lib/validators";

/**
 * POST /api/auth/[action]
 * register | login | logout | verify-email | resend-verification |
 * forgot-password | reset-password
 */
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  try {
    switch (action) {
      case "register":
        return await handleRegister(request);
      case "login":
        return await handleLogin(request);
      case "logout":
        return await handleLogout();
      case "verify-email":
        return await handleVerifyEmail(request);
      case "resend-verification":
        return await handleResendVerification();
      case "forgot-password":
        return await handleForgotPassword(request);
      case "reset-password":
        return await handleResetPassword(request);
      default:
        return fail("Unknown authentication action.", 404);
    }
  } catch (error) {
    return handleRouteError(error);
  }
}

async function handleRegister(request: Request) {
  const parsed = await parseBody(request, registerSchema);
  if ("response" in parsed) return parsed.response;
  const { displayName, email, password } = parsed.data;

  const existing = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, email)).limit(1);
  if (existing.length > 0) {
    return fail("An account with that email already exists. Try signing in instead.", 409);
  }

  const [created] = await db
    .insert(profiles)
    .values({ email, displayName, passwordHash: hashPassword(password) })
    .returning({ id: profiles.id, email: profiles.email, displayName: profiles.displayName });
  if (!created) return fail("Could not create that account. Please try again.", 500);

  await db.insert(userRoles).values({ userId: created.id, role: "user" }).onConflictDoNothing();

  const token = await issueAuthToken(created.id, "email_verification", 60 * 24);
  const verifyUrl = appUrl(`/verify-email?token=${encodeURIComponent(token)}`);
  const mail = await sendMail({
    to: email,
    subject: "Verify your Melodify email",
    text: `Welcome to Melodify, ${displayName}!\n\nConfirm your email address to finish setting up your account:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
  });

  await createSession(created.id);

  return ok(
    {
      user: { id: created.id, email: created.email, displayName: created.displayName },
<<<<<<< HEAD
      verification: { sent: mail.delivered, url: mail.delivered || process.env.NODE_ENV === "production" ? undefined : verifyUrl },
=======
      verification: { sent: mail.delivered, url: mail.delivered ? undefined : verifyUrl },
>>>>>>> f54242eb078b69febe18c8c16c2cf64c7405b954
    },
    201,
  );
}

async function handleLogin(request: Request) {
  const parsed = await parseBody(request, loginSchema);
  if ("response" in parsed) return parsed.response;
  const { email, password } = parsed.data;

  const rows = await db
    .select({ id: profiles.id, email: profiles.email, displayName: profiles.displayName, passwordHash: profiles.passwordHash, isSuspended: profiles.isSuspended })
    .from(profiles)
    .where(eq(profiles.email, email))
    .limit(1);
  const user = rows[0];

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return fail("Incorrect email or password.", 401);
  }
  if (user.isSuspended) {
    return fail("This account has been suspended. Please contact support.", 403);
  }

  await db.insert(userRoles).values({ userId: user.id, role: "user" }).onConflictDoNothing();
  await createSession(user.id);

  return ok({ user: { id: user.id, email: user.email, displayName: user.displayName } });
}

async function handleLogout() {
  await destroySession();
  return ok({ signedOut: true });
}

async function handleVerifyEmail(request: Request) {
  const parsed = await parseBody(request, tokenSchema);
  if ("response" in parsed) return parsed.response;

  const token = await consumeAuthToken(parsed.data.token, "email_verification");
  if (!token) return fail("This verification link is invalid or has expired. Request a new one from your account.", 400);

  await db.update(profiles).set({ emailVerified: true, updatedAt: new Date() }).where(eq(profiles.id, token.userId));
  return ok({ verified: true });
}

async function handleResendVerification() {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;
  if (auth.user.emailVerified) return ok({ verified: true, sent: false });

  const token = await issueAuthToken(auth.user.id, "email_verification", 60 * 24);
  const verifyUrl = appUrl(`/verify-email?token=${encodeURIComponent(token)}`);
  const mail = await sendMail({
    to: auth.user.email,
    subject: "Verify your Melodify email",
    text: `Confirm your email address:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
  });
<<<<<<< HEAD
  return ok({ verified: false, sent: mail.delivered, url: mail.delivered || process.env.NODE_ENV === "production" ? undefined : verifyUrl });
=======
  return ok({ verified: false, sent: mail.delivered, url: mail.delivered ? undefined : verifyUrl });
>>>>>>> f54242eb078b69febe18c8c16c2cf64c7405b954
}

async function handleForgotPassword(request: Request) {
  const parsed = await parseBody(request, forgotPasswordSchema);
  if ("response" in parsed) return parsed.response;

  const rows = await db.select({ id: profiles.id }).from(profiles).where(eq(profiles.email, parsed.data.email)).limit(1);
  const user = rows[0];

  // Always answer with the same shape so accounts cannot be enumerated.
  if (!user) return ok({ sent: true });

  const token = await issueAuthToken(user.id, "password_reset", 60);
  const resetUrl = appUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  const mail = await sendMail({
    to: parsed.data.email,
    subject: "Reset your Melodify password",
    text: `Someone requested a password reset for your Melodify account.\n\n${resetUrl}\n\nThis link expires in 60 minutes. If this wasn't you, you can ignore this email.`,
  });

<<<<<<< HEAD
  return ok({ sent: true, delivered: mail.delivered, url: mail.delivered || process.env.NODE_ENV === "production" ? undefined : resetUrl });
=======
  return ok({ sent: true, delivered: mail.delivered, url: mail.delivered ? undefined : resetUrl });
>>>>>>> f54242eb078b69febe18c8c16c2cf64c7405b954
}

async function handleResetPassword(request: Request) {
  const parsed = await parseBody(request, resetPasswordSchema);
  if ("response" in parsed) return parsed.response;

  const token = await consumeAuthToken(parsed.data.token, "password_reset");
  if (!token) return fail("This reset link is invalid or has expired. Please request a new one.", 400);

  await db
    .update(profiles)
    .set({ passwordHash: hashPassword(parsed.data.password), updatedAt: new Date() })
    .where(eq(profiles.id, token.userId));

  // Invalidate every existing session after a password change.
  await db.delete(sessions).where(eq(sessions.userId, token.userId));

  return ok({ reset: true });
}

/** GET /api/auth/session — lightweight session probe used by the client. */
export async function GET(_request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "session") return fail("Unknown authentication action.", 404);
  const user = await getSessionUser();
  return ok({ user });
}
