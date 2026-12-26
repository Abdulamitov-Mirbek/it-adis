import { NextRequest } from "next/server";
import { isApplicationStatus, updateApplicationStatus } from "@/lib/server/applications";
import { requireAdmin } from "@/lib/server/auth";
import { badRequest, handle, readJsonObject } from "@/lib/server/http";
import { APPLICATION_STATUSES } from "@/lib/server/types";

/**
 * Move an application through the pipeline. An invalid status is a 400 the
 * admin UI can explain, not a Postgres enum error surfacing as a 500.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("PATCH /api/admin/applications/:id/status", async () => {
    await requireAdmin(req);
    const body = await readJsonObject(req);
    if (!isApplicationStatus(body.status)) {
      throw badRequest(`status must be one of: ${APPLICATION_STATUSES.join(", ")}`);
    }
    return updateApplicationStatus(id, body.status);
  });
}
