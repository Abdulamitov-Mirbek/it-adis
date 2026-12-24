import { NextRequest } from "next/server";
import { PAGE_VIEW_SCHEMA, trackPageView, type PageViewInput } from "@/lib/server/content";
import { readJsonObject } from "@/lib/server/http";
import { ANALYTICS_LIMIT, enforceRateLimit } from "@/lib/server/rate-limit";
import { validate } from "@/lib/server/validate";

/**
 * Page-view beacon. Public because the browser calls it on every navigation.
 *
 * It answers 204 whatever happens — rate limited, invalid, database down:
 * analytics must never surface an error to a visitor, and a dropped view is
 * not worth a retry.
 */
export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, ANALYTICS_LIMIT);
    const input = validate<PageViewInput>(await readJsonObject(req), PAGE_VIEW_SCHEMA);
    await trackPageView(input);
  } catch {
    // Swallowed deliberately; unwrap() has already logged a database failure.
  }
  return new Response(null, { status: 204 });
}
