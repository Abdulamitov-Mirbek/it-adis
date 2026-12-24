import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  SITE_CONTENT_SCHEMA,
  getSiteContent,
  updateSiteContent,
  type SiteContentInput,
} from "@/lib/server/content";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

export async function GET(req: NextRequest) {
  return handle("GET /api/admin/site-content", async () => {
    await requireAdmin(req);
    return getSiteContent();
  });
}

export async function PATCH(req: NextRequest) {
  return handle("PATCH /api/admin/site-content", async () => {
    await requireAdmin(req);
    const input = validate<SiteContentInput>(await readJsonObject(req), SITE_CONTENT_SCHEMA);
    return updateSiteContent(input);
  });
}
