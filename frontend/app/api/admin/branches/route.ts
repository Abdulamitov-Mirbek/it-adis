import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  BRANCH_SCHEMA,
  createBranch,
  findAllBranches,
  type BranchInput,
} from "@/lib/server/branches";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

/** Every branch, hidden included — the public site has its own endpoint. */
export async function GET(req: NextRequest) {
  return handle("GET /api/admin/branches", async () => {
    await requireAdmin(req);
    return findAllBranches();
  });
}

export async function POST(req: NextRequest) {
  return handle("POST /api/admin/branches", async () => {
    await requireAdmin(req);
    return createBranch(validate<BranchInput>(await readJsonObject(req), BRANCH_SCHEMA));
  });
}
