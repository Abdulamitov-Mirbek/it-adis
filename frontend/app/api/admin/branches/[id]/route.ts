import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  BRANCH_SCHEMA,
  removeBranch,
  updateBranch,
  type BranchInput,
} from "@/lib/server/branches";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("PATCH /api/admin/branches/:id", async () => {
    await requireAdmin(req);
    const input = validate<BranchInput>(await readJsonObject(req), BRANCH_SCHEMA, {
      partial: true,
    });
    return updateBranch(id, input);
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("DELETE /api/admin/branches/:id", async () => {
    await requireAdmin(req);
    return removeBranch(id);
  });
}
