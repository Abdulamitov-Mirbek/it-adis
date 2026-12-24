import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  REVIEW_SCHEMA,
  removeReview,
  updateReview,
  type ReviewInput,
} from "@/lib/server/content";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("PATCH /api/admin/reviews/:id", async () => {
    await requireAdmin(req);
    const input = validate<ReviewInput>(await readJsonObject(req), REVIEW_SCHEMA, {
      partial: true,
    });
    return updateReview(id, input);
  });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("DELETE /api/admin/reviews/:id", async () => {
    await requireAdmin(req);
    return removeReview(id);
  });
}
