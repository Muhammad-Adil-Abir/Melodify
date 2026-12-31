import { handleRouteError, ok, requireApiAdmin } from "@/lib/http";
import { getAdminUsers } from "@/services/admin";

/** GET /api/admin/users?query= — admin only user directory. */
export async function GET(request: Request) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  try {
    const url = new URL(request.url);
    const users = await getAdminUsers(url.searchParams.get("query") ?? undefined);
    return ok({ users });
  } catch (error) {
    return handleRouteError(error);
  }
}
