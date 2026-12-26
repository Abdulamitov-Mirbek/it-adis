import { getSiteContent } from "@/lib/server/content";
import { FALLBACK_SITE_CONTENT } from "@/lib/server/fallback-data";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  return handle("GET /api/public/site-content", getSiteContent, () => FALLBACK_SITE_CONTENT);
}
