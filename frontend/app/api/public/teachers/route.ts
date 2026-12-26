import { findPublicTeachers } from "@/lib/server/content";
import { FALLBACK_TEACHERS } from "@/lib/server/fallback-data";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Active teachers. Built-in roster only if the database cannot be read. */
export async function GET() {
  return handle("GET /api/public/teachers", findPublicTeachers, () => FALLBACK_TEACHERS);
}
