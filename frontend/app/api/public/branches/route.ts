import { FALLBACK_BRANCHES } from "@/lib/branches";
import { findPublicBranches } from "@/lib/server/branches";
import { handle } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Visible branches. The built-in list only if the database cannot be read. */
export async function GET() {
  return handle("GET /api/public/branches", findPublicBranches, () => FALLBACK_BRANCHES);
}
