import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/auth-forms";
import { getSessionUser } from "@/lib/auth";

export const metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user && !user.isSuspended) redirect("/");
  return <RegisterForm />;
}
