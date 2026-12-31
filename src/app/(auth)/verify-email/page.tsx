import { VerifyEmailStatus } from "@/components/auth/auth-forms";

export const metadata = { title: "Verify email" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <VerifyEmailStatus token={token ?? ""} />;
}
