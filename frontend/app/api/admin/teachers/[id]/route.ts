import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  TEACHER_SCHEMA,
  removeTeacher,
  updateTeacher,
  type TeacherInput,
} from "@/lib/server/content";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("PATCH /api/admin/teachers/:id", async () => {
    await requireAdmin(req);
    const input = validate<TeacherInput>(await readJsonObject(req), TEACHER_SCHEMA, {
      partial: true,
    });
    return updateTeacher(id, input);
  });
}

/** Deletes the row and, best effort, its photo in storage. */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handle("DELETE /api/admin/teachers/:id", async () => {
    await requireAdmin(req);
    return removeTeacher(id);
  });
}
