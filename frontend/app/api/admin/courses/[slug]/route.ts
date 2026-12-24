import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  COURSE_SCHEMA,
  archiveCourse,
  updateCourse,
  type CourseInput,
} from "@/lib/server/courses";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  return handle("PATCH /api/admin/courses/:slug", async () => {
    await requireAdmin(req);
    const input = validate<CourseInput>(await readJsonObject(req), COURSE_SCHEMA, {
      partial: true,
    });
    return updateCourse(slug, input);
  });
}

/** Soft-delete: isActive is flipped rather than the row dropped, so
 *  applications that reference the course keep their relation. */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  return handle("DELETE /api/admin/courses/:slug", async () => {
    await requireAdmin(req);
    return archiveCourse(slug);
  });
}
