"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, CheckCircle2, Loader2, LogIn, MailCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

const passwordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});
const registerFormSchema = z.object({
  displayName: z.string().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().regex(EMAIL_REGEX, "Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});
const forgotFormSchema = z.object({ email: z.string().regex(EMAIL_REGEX, "Enter a valid email address") });

type Json = { ok?: boolean; error?: string; data?: Record<string, unknown> };

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; json: Json }> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await response.json()) as Json;
    return { ok: response.ok && Boolean(json.ok), json };
  } catch {
    return { ok: false, json: { ok: false, error: "Network error. Please check your connection and try again." } };
  }
}

/* ------------------------------------------------------------------- login */

export function LoginForm({
  googleConfigured,
  oauthError,
  resetDone,
}: {
  next?: string;
  googleConfigured: boolean;
  oauthError?: string;
  resetDone?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const messages: Record<string, string> = {
      "not-configured": "Google sign-in is not configured for this deployment. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable it.",
      "state-mismatch": "The Google sign-in request expired. Please try again.",
      "token-exchange-failed": "Google sign-in could not be completed. Please try again.",
      "profile-fetch-failed": "We could not read your Google profile. Please try again.",
      "email-unverified": "Your Google email address is not verified.",
      suspended: "This account has been suspended.",
      "server-error": "Something went wrong during Google sign-in.",
    };
    if (oauthError) setError(messages[oauthError] ?? "Google sign-in failed. Please try again.");
    if (resetDone) toast.success("Password updated. You can sign in with your new password.");
  }, [oauthError, resetDone]);

  async function login(emailValue: string, passwordValue: string) {
    setError(null);
    setPending(true);
    const { ok, json } = await postJson("/api/auth/login", { email: emailValue, password: passwordValue });
    if (!ok) {
      setError(json.error ?? "Could not sign you in.");
      setPending(false);
      return;
    }
    toast.success("Welcome back!");
    router.push(nextPath.startsWith("/") ? nextPath : "/");
    router.refresh();
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Sign in to Melodify</h1>
        <p className="mt-2 text-sm text-muted">Your music, your mood, your world.</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void login(email, password);
        }}
      >
        <Field label="Email">
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs font-medium text-muted hover:text-white hover:underline">
            Forgot your password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Sign in
        </Button>
      </form>

      <div className="relative py-1 text-center text-[11px] uppercase tracking-widest text-muted-2">
        <span className="relative z-10 bg-ink px-3">or</span>
        <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
      </div>

      <div className="space-y-3">
        <Button asChild variant={googleConfigured ? "secondary" : "outline"} size="lg" className="w-full">
          <a href="/api/oauth/google">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
              <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8Z" />
              <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8H1.3v3.1A12 12 0 0 0 12 24Z" />
              <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
              <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z" />
            </svg>
            Continue with Google
          </a>
        </Button>
        {!googleConfigured ? (
          <p className="text-xs text-muted-2">
            Google OAuth is wired up but needs <code className="text-muted">GOOGLE_CLIENT_ID</code> and{" "}
            <code className="text-muted">GOOGLE_CLIENT_SECRET</code> in the environment.
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand">
          <ShieldCheck className="h-4 w-4" /> Demo accounts
        </p>
        <p className="mt-1.5 text-xs text-muted">
          Seeded by the seeder so you can explore both roles immediately.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button variant="secondary" size="sm" disabled={pending} onClick={() => void login("demo@melodify.app", "melodify123")}>
            Listener demo
          </Button>
          <Button variant="secondary" size="sm" disabled={pending} onClick={() => void login("admin@melodify.app", "melodify123")}>
            Admin demo
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted">
        New to Melodify?{" "}
        <Link href="/register" className="font-semibold text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- register */

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [verifyUrl, setVerifyUrl] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerFormSchema>>({ resolver: zodResolver(registerFormSchema) });

  async function onSubmit(values: z.infer<typeof registerFormSchema>) {
    setError(null);
    const { ok, json } = await postJson("/api/auth/register", values);
    if (!ok) {
      setError(json.error ?? "Could not create your account.");
      return;
    }
    const verification = json.data?.verification as { sent?: boolean; url?: string } | undefined;
    toast.success("Account created — welcome to Melodify!");
    if (verification?.url) {
      setVerifyUrl(verification.url);
      return;
    }
    router.push("/");
    router.refresh();
  }

  if (verifyUrl) {
    return (
      <div className="space-y-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/15 text-brand">
          <MailCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Confirm your email</h1>
          <p className="mt-2 text-sm text-muted">
            Your account is ready. Transactional email is not configured in this environment, so use this single-use
            verification link to finish confirming your address:
          </p>
        </div>
        <Link
          href={verifyUrl.replace(/^https?:\/\/[^/]+/, "")}
          className="block break-all rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm font-medium text-brand hover:underline"
        >
          {verifyUrl}
        </Link>
        <Button asChild size="lg" className="w-full">
          <Link href="/">
            Continue to Melodify <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Create your account</h1>
        <p className="mt-2 text-sm text-muted">Free forever. Your library syncs to your account.</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Display name" error={errors.displayName?.message}>
          <Input placeholder="Alex Rivera" autoComplete="name" {...register("displayName")} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <Input type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
        </Field>
        <Field label="Password" error={errors.password?.message} hint="At least 8 characters.">
          <Input type="password" placeholder="••••••••" autoComplete="new-password" {...register("password")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          Create account
        </Button>
      </form>

      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

/* --------------------------------------------------------- forgot password */

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotFormSchema>>({ resolver: zodResolver(forgotFormSchema) });

  async function onSubmit(values: z.infer<typeof forgotFormSchema>) {
    setError(null);
    const { ok, json } = await postJson("/api/auth/forgot-password", values);
    if (!ok) {
      setError(json.error ?? "Could not start the reset process.");
      return;
    }
    setSent(true);
    setResetUrl(typeof json.data?.url === "string" ? json.data.url : null);
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Forgot your password?</h1>
        <p className="mt-2 text-sm text-muted">
          Enter your email and we&apos;ll send you a secure, single-use link to choose a new password.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      {sent ? (
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-brand">
            <CheckCircle2 className="h-4 w-4" /> If that account exists, a reset link is on its way.
          </p>
          <p className="text-sm text-muted">
            The link expires in 60 minutes. Check your spam folder if you don&apos;t see it.
          </p>
          {resetUrl ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-2">
                Email delivery is not configured here, so use this link directly:
              </p>
              <Link
                href={resetUrl.replace(/^https?:\/\/[^/]+/, "")}
                className="block break-all rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm font-medium text-brand hover:underline"
              >
                {resetUrl}
              </Link>
            </div>
          ) : null}
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field label="Email" error={errors.email?.message}>
            <Input type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
          </Field>
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            Send reset link
          </Button>
        </form>
      )}

      <p className="text-sm text-muted">
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

/* ---------------------------------------------------------- reset password */

const resetFormSchema = passwordSchema
  .extend({ confirm: z.string().min(8, "Please confirm your password") })
  .refine((values) => values.password === values.confirm, { message: "Passwords do not match", path: ["confirm"] });

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetFormSchema>>({ resolver: zodResolver(resetFormSchema) });

  async function onSubmit(values: z.infer<typeof resetFormSchema>) {
    setError(null);
    const { ok, json } = await postJson("/api/auth/reset-password", { token, password: values.password });
    if (!ok) {
      setError(json.error ?? "Could not reset your password.");
      return;
    }
    toast.success("Password updated. Please sign in.");
    router.push("/login?reset=1");
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Choose a new password</h1>
        <p className="mt-2 text-sm text-muted">All other sessions will be signed out once you save.</p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="New password" error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" placeholder="••••••••" {...register("password")} />
        </Field>
        <Field label="Confirm password" error={errors.confirm?.message}>
          <Input type="password" autoComplete="new-password" placeholder="••••••••" {...register("confirm")} />
        </Field>
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          Save new password
        </Button>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------ verify email */

export function VerifyEmailStatus({ token }: { token: string }) {
  const [state, setState] = useState<"pending" | "done" | "error">(token ? "pending" : "error");
  const [message, setMessage] = useState(token ? "" : "This page needs a verification token from your email.");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      const { ok, json } = await postJson("/api/auth/verify-email", { token });
      if (cancelled) return;
      if (ok) {
        setState("done");
        toast.success("Email verified");
      } else {
        setState("error");
        setMessage(json.error ?? "This verification link is invalid or has expired.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="space-y-6">
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-full ${
          state === "error" ? "bg-red-500/15 text-red-300" : "bg-brand/15 text-brand"
        }`}
      >
        {state === "pending" ? <Loader2 className="h-6 w-6 animate-spin" /> : state === "done" ? <CheckCircle2 className="h-6 w-6" /> : <MailCheck className="h-6 w-6" />}
      </div>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          {state === "pending" ? "Verifying your email…" : state === "done" ? "Email verified" : "Verification failed"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {state === "done"
            ? "Thanks! Your Melodify account is fully set up."
            : state === "error"
              ? message
              : "This only takes a second."}
        </p>
      </div>
      <Button asChild size="lg" className="w-full">
        <Link href={state === "done" ? "/" : "/login"}>
          {state === "done" ? "Start listening" : "Back to sign in"} <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </div>
  );
}
