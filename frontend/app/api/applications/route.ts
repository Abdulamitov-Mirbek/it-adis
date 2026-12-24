import { NextRequest } from "next/server";
import {
  APPLICATION_SCHEMA,
  createApplication,
  type ApplicationInput,
} from "@/lib/server/applications";
import { handle, readJsonObject } from "@/lib/server/http";
import { APPLICATION_LIMIT, enforceRateLimit } from "@/lib/server/rate-limit";
import { validate } from "@/lib/server/validate";

/**
 * Public application form.
 *
 * Deliberately has no fallback: a success message for a submission that was
 * written nowhere is worse than a visible failure the applicant can retry.
 */
export async function POST(req: NextRequest) {
  return handle("POST /api/applications", async () => {
    enforceRateLimit(req, APPLICATION_LIMIT);
    const input = validate<ApplicationInput>(await readJsonObject(req), APPLICATION_SCHEMA);
    return createApplication(input);
  });
}
