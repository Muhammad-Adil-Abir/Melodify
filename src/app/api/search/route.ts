import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { searchHistory } from "@/db/schema";
import { handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { searchHistorySchema } from "@/lib/validators";
import { getSearchSuggestions, searchCatalog } from "@/services/catalog";

/**
 * GET /api/search?q=&mode=all|suggest|history
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = (url.searchParams.get("q") ?? "").slice(0, 100);
    const mode = url.searchParams.get("mode") ?? "all";

    if (mode === "suggest") {
      return ok(await getSearchSuggestions(query));
    }

    if (mode === "history") {
      const auth = await requireApiUser();
      if ("response" in auth) return auth.response;
      const rows = await db
        .select({ id: searchHistory.id, query: searchHistory.query, createdAt: searchHistory.createdAt })
        .from(searchHistory)
        .where(eq(searchHistory.userId, auth.user.id))
        .orderBy(desc(searchHistory.createdAt))
        .limit(8);
      return ok({ history: rows.map((row) => ({ id: row.id, query: row.query })) });
    }

    if (!query.trim()) {
      return ok({ tracks: [], albums: [], artists: [], playlists: [] });
    }
    return ok(await searchCatalog(query, 12));
  } catch (error) {
    return handleRouteError(error);
  }
}

/** POST /api/search — stores a search term in the signed-in user's history. */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, searchHistorySchema);
    if ("response" in parsed) return parsed.response;

    await db
      .insert(searchHistory)
      .values({ userId: auth.user.id, query: parsed.data.query })
      .onConflictDoUpdate({
        target: [searchHistory.userId, searchHistory.query],
        set: { createdAt: new Date() },
      });
    return ok({ saved: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** DELETE /api/search — clears the search history. */
export async function DELETE() {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    await db.delete(searchHistory).where(eq(searchHistory.userId, auth.user.id));
    return ok({ cleared: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
