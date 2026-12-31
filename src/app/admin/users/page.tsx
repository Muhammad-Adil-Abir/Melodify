import { UserManager } from "@/components/admin/user-manager";
import { requireUser } from "@/lib/auth";
import { getAdminUsers } from "@/services/admin";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const [users, viewer] = await Promise.all([getAdminUsers(), requireUser()]);
  return <UserManager users={users} currentUserId={viewer.id} />;
}
