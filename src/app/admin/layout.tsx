import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

/** Every /admin route is protected server-side; non-admins are redirected. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();

  return (
    <div className="min-h-screen bg-ink">
      <AdminNav user={user} />
      <main className="mx-auto max-w-[1400px] px-4 pb-20 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
