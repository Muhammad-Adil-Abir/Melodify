import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/auth-forms";
import { getSessionUser } from "@/lib/auth";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; oauth?: string; reset?: string }>;
}) {
  const user = await getSessionUser();
  if (user && !user.isSuspended) redirect("/");

  const params = await searchParams;
  const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return <LoginForm googleConfigured={googleConfigured} oauthError={params.oauth} resetDone={params.reset === "1"} />;
}
