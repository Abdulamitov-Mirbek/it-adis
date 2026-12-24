import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  REVIEW_SCHEMA,
  createReview,
  findAllReviews,
  type ReviewInput,
} from "@/lib/server/content";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

/** Every review, unpublished included. */
export async function GET(req: NextRequest) {
  return handle("GET /api/admin/reviews", async () => {
    await requireAdmin(req);
    return findAllReviews();
  });
}

export async function POST(req: NextRequest) {
  return handle("POST /api/admin/reviews", async () => {
    await requireAdmin(req);
    const input = validate<ReviewInput>(await readJsonObject(req), REVIEW_SCHEMA);
    return createReview(input);
  });
}
