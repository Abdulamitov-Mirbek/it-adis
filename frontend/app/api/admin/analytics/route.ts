import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import { getAnalytics, parseDays } from "@/lib/server/content";
import { handle } from "@/lib/server/http";

/** Traffic summary. `?days=` (1–365, default 30). */
export async function GET(req: NextRequest) {
  return handle("GET /api/admin/analytics", async () => {
    await requireAdmin(req);
    return getAnalytics(parseDays(req.nextUrl.searchParams.get("days")));
  });
}
