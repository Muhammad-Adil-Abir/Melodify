import { handleRouteError, ok, parseBody, requireApiUser } from "@/lib/http";
import { playEventSchema } from "@/lib/validators";
import { recordPlay } from "@/services/library";

/** POST /api/history — records a play (listening history + recently played). */
export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("response" in auth) return auth.response;

  try {
    const parsed = await parseBody(request, playEventSchema);
    if ("response" in parsed) return parsed.response;

    const recorded = await recordPlay(auth.user.id, parsed.data.trackId, parsed.data.msPlayed ?? 0);
    return ok({ recorded });
  } catch (error) {
    return handleRouteError(error);
  }
}
