import { NextRequest } from "next/server";
import { markApplicationRead } from "@/lib/server/applications";
import { requireAdmin } from "@/lib/server/auth";
import { handle, readJsonObject } from "@/lib/server/http";

/**
 * Mark an application read or unread. Body `{ isRead?: boolean }`; a missing
 * value means "read", and — as the Nest handler coerced it — only `true` or
 * the string "true" counts as true once a value is given.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("PATCH /api/admin/applications/:id/read", async () => {
    await requireAdmin(req);
    const body = await readJsonObject(req, { allowEmpty: true });
    const raw = body.isRead;
    const isRead = raw === undefined || raw === true || raw === "true";
    return markApplicationRead(id, isRead);
  });
}
