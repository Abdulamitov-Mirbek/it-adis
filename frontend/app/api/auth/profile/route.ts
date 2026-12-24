import { NextRequest } from "next/server";
import { getProfile, requireAdmin } from "@/lib/server/auth";
import { handle } from "@/lib/server/http";

export async function GET(req: NextRequest) {
  return handle("GET /api/auth/profile", async () => {
    const { userId } = await requireAdmin(req);
    return getProfile(userId);
  });
}
