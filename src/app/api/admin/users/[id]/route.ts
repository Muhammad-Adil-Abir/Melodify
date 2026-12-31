import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, sessions, userRoles } from "@/db/schema";
import { fail, handleRouteError, ok, parseBody, requireApiAdmin } from "@/lib/http";
import { adminUserUpdateSchema } from "@/lib/validators";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/admin/users/[id] — suspend, reactivate, promote, or demote a member. */
export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const { id } = await params;
    const parsed = await parseBody(request, adminUserUpdateSchema);
    if ("response" in parsed) return parsed.response;
    const { action } = parsed.data;

    if (id === auth.user.id) {
      return fail("You cannot change your own access from the admin console.", 400);
    }

    const rows = await db
      .select({ id: profiles.id, role: userRoles.role, isSuspended: profiles.isSuspended })
      .from(profiles)
      .leftJoin(userRoles, eq(userRoles.userId, profiles.id))
      .where(eq(profiles.id, id))
      .limit(1);
    const target = rows[0];
    if (!target) return fail("User not found.", 404);
    const targetRole = target.role === "admin" ? "admin" : "user";

    switch (action) {
      case "suspend": {
        if (targetRole === "admin") return fail("Demote this administrator before suspending the account.", 400);
        await db.update(profiles).set({ isSuspended: true, updatedAt: new Date() }).where(eq(profiles.id, id));
        // Revoke every active session so the suspension takes effect immediately.
        await db.delete(sessions).where(eq(sessions.userId, id));
        break;
      }
      case "reactivate": {
        await db.update(profiles).set({ isSuspended: false, updatedAt: new Date() }).where(eq(profiles.id, id));
        break;
      }
      case "promote": {
        await db
          .insert(userRoles)
          .values({ userId: id, role: "admin" })
          .onConflictDoUpdate({ target: userRoles.userId, set: { role: "admin" } });
        break;
      }
      case "demote": {
        if (targetRole !== "admin") return fail("That member is not an administrator.", 400);
        await db.update(userRoles).set({ role: "user" }).where(eq(userRoles.userId, id));
        break;
      }
    }

    return ok({ updated: true, action });
  } catch (error) {
    return handleRouteError(error);
  }
}
