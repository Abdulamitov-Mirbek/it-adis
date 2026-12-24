import { NextRequest } from "next/server";
import { findAllCourses } from "@/lib/server/courses";
import { FALLBACK_COURSES } from "@/lib/server/fallback-data";
import { handle } from "@/lib/server/http";

/** Active courses; `?featured=true` narrows to featured ones. */
export async function GET(req: NextRequest) {
  const featuredOnly = req.nextUrl.searchParams.get("featured") === "true";
  return handle(
    "GET /api/courses",
    () => findAllCourses(featuredOnly),
    () => FALLBACK_COURSES
  );
}
