import { NextRequest } from "next/server";
import {
  getAdminApplications,
  isApplicationStatus,
  parsePaging,
} from "@/lib/server/applications";
import { requireAdmin } from "@/lib/server/auth";
import { badRequest, handle } from "@/lib/server/http";
import { APPLICATION_STATUSES } from "@/lib/server/types";

/** Paged applications, newest first. `?page=&limit=&status=`. */
export async function GET(req: NextRequest) {
  return handle("GET /api/admin/applications", async () => {
    await requireAdmin(req);
    const params = req.nextUrl.searchParams;
    const { page, limit } = parsePaging(params);
    const status = params.get("status") || undefined;
    if (status !== undefined && !isApplicationStatus(status)) {
      throw badRequest(`status must be one of: ${APPLICATION_STATUSES.join(", ")}`);
    }
    return getAdminApplications(page, limit, status);
  });
}
