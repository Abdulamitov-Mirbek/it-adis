import "server-only";
import { notFound } from "./http";
import { from, newId, nowIso, unwrap } from "./supabase";
import { COURSE_LEVELS, TABLES, type Course } from "./types";
import type { Schema } from "./validate";

/** CreateCourseDto. PATCH validates the same schema with every field optional. */
export const COURSE_SCHEMA: Schema = {
  slug: { type: "string" },
  title: { type: "string" },
  description: { type: "string" },
  longDesc: { type: "string", optional: true },
  duration: { type: "string" },
  level: { type: "enum", values: COURSE_LEVELS },
  price: { type: "int" },
  isFeatured: { type: "boolean", optional: true },
  // The admin course dialog sends this to toggle a course on or off.
  isActive: { type: "boolean", optional: true },
  order: { type: "int", optional: true },
  tags: { type: "stringArray" },
};

export type CourseInput = Partial<
  Pick<
    Course,
    | "slug"
    | "title"
    | "description"
    | "longDesc"
    | "duration"
    | "level"
    | "price"
    | "isFeatured"
    | "isActive"
    | "order"
    | "tags"
  >
>;

/** Public catalogue: active courses in display order. */
export async function findAllCourses(featuredOnly: boolean): Promise<Course[]> {
  let query = from(TABLES.courses)
    .select("*")
    .eq("isActive", true)
    .order("order", { ascending: true });
  if (featuredOnly) query = query.eq("isFeatured", true);
  return unwrap<Course[]>(await query, "courses.findAll");
}

async function findCourse(slug: string): Promise<Course> {
  // maybeSingle, not single: "no rows" must be a 404, not a 500.
  const course = unwrap<Course | null>(
    await from(TABLES.courses).select("*").eq("slug", slug).maybeSingle(),
    "courses.findOne"
  );
  if (!course) throw notFound(`Course "${slug}" not found`);
  return course;
}

export async function createCourse(input: CourseInput): Promise<Course> {
  const now = nowIso();
  return unwrap<Course>(
    await from(TABLES.courses)
      .insert({ id: newId(), ...input, createdAt: now, updatedAt: now })
      .select()
      .single(),
    "courses.create"
  );
}

export async function updateCourse(slug: string, input: CourseInput): Promise<Course> {
  await findCourse(slug);
  return unwrap<Course>(
    await from(TABLES.courses)
      .update({ ...input, updatedAt: nowIso() })
      .eq("slug", slug)
      .select()
      .single(),
    "courses.update"
  );
}

/** Archive rather than delete, so applications keep pointing at a real row. */
export async function archiveCourse(slug: string): Promise<Course> {
  await findCourse(slug);
  return unwrap<Course>(
    await from(TABLES.courses)
      .update({ isActive: false, updatedAt: nowIso() })
      .eq("slug", slug)
      .select()
      .single(),
    "courses.remove"
  );
}
