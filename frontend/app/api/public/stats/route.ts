import { getPublicStats } from "@/lib/server/content";
import { FALLBACK_STATS } from "@/lib/server/fallback-data";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle("GET /api/public/stats", getPublicStats, () => FALLBACK_STATS);
}
