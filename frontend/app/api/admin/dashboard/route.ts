import { NextRequest } from "next/server";
import { getDashboardStats } from "@/lib/server/applications";
import { requireAdmin } from "@/lib/server/auth";
import { handle } from "@/lib/server/http";

export async function GET(req: NextRequest) {
  return handle("GET /api/admin/dashboard", async () => {
    await requireAdmin(req);
    return getDashboardStats();
  });
}
