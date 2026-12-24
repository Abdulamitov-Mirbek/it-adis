import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/server/auth";
import {
  TEACHER_SCHEMA,
  createTeacher,
  findAllTeachers,
  type TeacherInput,
} from "@/lib/server/content";
import { handle, readJsonObject } from "@/lib/server/http";
import { validate } from "@/lib/server/validate";

/** Every teacher, archived included — the public site has its own endpoint. */
export async function GET(req: NextRequest) {
  return handle("GET /api/admin/teachers", async () => {
    await requireAdmin(req);
    return findAllTeachers();
  });
}

export async function POST(req: NextRequest) {
  return handle("POST /api/admin/teachers", async () => {
    await requireAdmin(req);
    const input = validate<TeacherInput>(await readJsonObject(req), TEACHER_SCHEMA);
    return createTeacher(input);
  });
}
