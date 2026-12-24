import { findPublicReviews } from "@/lib/server/content";
import { FALLBACK_REVIEWS } from "@/lib/server/fallback-data";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Published reviews. Built-in content only if the database cannot be read. */
export async function GET() {
  return handle("GET /api/public/reviews", findPublicReviews, () => FALLBACK_REVIEWS);
}
