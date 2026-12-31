import { handleRouteError, ok, requireApiAdmin } from "@/lib/http";
import { getAdminCatalogCounts, getAdminStats, getRecentActivity } from "@/services/admin";

/** GET /api/admin/stats — admin only platform overview. */
export async function GET() {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const [stats, activity, counts] = await Promise.all([getAdminStats(), getRecentActivity(), getAdminCatalogCounts()]);
    return ok({ stats, activity, counts });
  } catch (error) {
    return handleRouteError(error);
  }
}
