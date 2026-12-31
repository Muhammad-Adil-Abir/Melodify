import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/auth-forms";

export const metadata = { title: "Reset password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Reset link missing</h1>
        <p className="text-sm text-muted">
          This page needs a valid reset token. Request a fresh link and we&apos;ll email you a new one.
        </p>
        <Link href="/forgot-password" className="inline-flex font-semibold text-brand hover:underline">
          Request a new reset link
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm token={token} />;
}
