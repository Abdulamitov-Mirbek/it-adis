import { NextRequest } from "next/server";
import { getAdminCourses, parsePaging } from "@/lib/server/applications";
import { requireAdmin } from "@/lib/server/auth";
import { COURSE_SCHEMA, createCourse, type CourseInput } from "@/lib/server/courses";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

/** Active courses with their application counts. `?page=&limit=`. */
export async function GET(req: NextRequest) {
  return handle("GET /api/admin/courses", async () => {
    await requireAdmin(req);
    const { page, limit } = parsePaging(req.nextUrl.searchParams);
    return getAdminCourses(page, limit);
  });
}

export async function POST(req: NextRequest) {
  return handle("POST /api/admin/courses", async () => {
    await requireAdmin(req);
    const input = validate<CourseInput>(await readJsonObject(req), COURSE_SCHEMA);
    return createCourse(input);
  });
}
