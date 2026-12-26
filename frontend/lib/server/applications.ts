import "server-only";
import { notFound } from "./http";
import { from, newId, nowIso, unwrap, unwrapCount } from "./supabase";
import {
  APPLICATION_STATUSES,
  TABLES,
  type Application,
  type ApplicationStatus,
  type Course,
} from "./types";
import type { Schema } from "./validate";

// ── Public form ─────────────────────────────────────────────────────────────

/** CreateApplicationDto. */
export const APPLICATION_SCHEMA: Schema = {
  name: { type: "string", minLength: 2, maxLength: 100 },
  email: { type: "email" },
  phone: { type: "string", optional: true, maxLength: 30 },
  // Required by the form, optional here: a page opened before these fields
  // existed must still be able to send its application.
  age: { type: "int", optional: true, min: 5, max: 100 },
  city: { type: "string", optional: true, maxLength: 100 },
  // Optional: a visitor may pick a course, type their own wish, or not know
  // yet. The form must never be rejected over it.
  program: { type: "string", optional: true, maxLength: 100 },
  message: { type: "string", optional: true, maxLength: 2000 },
};

export interface ApplicationInput {
  name: string;
  email: string;
  phone?: string | null;
  age?: number | null;
  city?: string | null;
  program?: string | null;
  message?: string | null;
}

/** Stored when the visitor chose nothing; the column is NOT NULL. */
export const PROGRAM_NOT_CHOSEN = "Не выбрано";

/** PostgREST: the request names a column the table does not have. */
const UNKNOWN_COLUMN = "PGRST204";

export async function createApplication(input: ApplicationInput) {
  const now = nowIso();
  const age = input.age ?? null;
  const city = input.city?.trim() || null;
  const row = {
    id: newId(),
    name: input.name,
    email: input.email,
    phone: input.phone ?? null,
    program: input.program?.trim() || PROGRAM_NOT_CHOSEN,
    message: input.message ?? null,
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
  };
  const insert = (values: object) =>
    from(TABLES.applications).insert(values).select().single();

  let result = await insert({ ...row, age, city });
  if (result.error?.code === UNKNOWN_COLUMN) {
    // 007_application_age_city.sql has not been run yet. An application must
    // not be lost over that: keep the answers in the message instead.
    console.warn("[IT ADIS] applications.age/city are missing; run 007_application_age_city.sql");
    const extra = [age !== null && `Возраст: ${age}`, city && `Город: ${city}`].filter(Boolean);
    result = await insert({
      ...row,
      message: [extra.join(", "), row.message].filter(Boolean).join("\n") || null,
    });
  }
  const application = unwrap<Application>(result, "applications.create");

  // Id only: the log is not the place for an applicant's name and e-mail.
  console.log(`[IT ADIS] New application ${application.id} for "${application.program}"`);

  return {
    success: true,
    id: application.id,
    message: "Application received. We will contact you within 24 hours.",
  };
}

// ── Admin ───────────────────────────────────────────────────────────────────

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return (
    typeof value === "string" && (APPLICATION_STATUSES as readonly string[]).includes(value)
  );
}

/**
 * An update that matches no row is not an error to PostgREST; `.single()`
 * then turns it into an opaque 500. maybeSingle + an explicit 404 says what
 * actually went wrong.
 */
function found(application: Application | null, id: string): Application {
  if (!application) throw notFound(`No application with id ${id}`);
  return application;
}

export async function updateApplicationStatus(
  id: string,
  status: ApplicationStatus
): Promise<Application> {
  // Acting on an application implies it has been seen, so this also clears
  // the unread badge.
  const now = nowIso();
  return found(
    unwrap<Application | null>(
      await from(TABLES.applications)
        .update({ status, isRead: true, readAt: now, updatedAt: now })
        .eq("id", id)
        .select()
        .maybeSingle(),
      "applications.updateStatus"
    ),
    id
  );
}

export async function markApplicationRead(id: string, isRead: boolean): Promise<Application> {
  const now = nowIso();
  return found(
    unwrap<Application | null>(
      await from(TABLES.applications)
        .update({ isRead, readAt: isRead ? now : null, updatedAt: now })
        .eq("id", id)
        .select()
        .maybeSingle(),
      "applications.markRead"
    ),
    id
  );
}

/** Page/limit from a query string, as the Nest controller read them. */
export function parsePaging(params: URLSearchParams): { page: number; limit: number } {
  const page = parseInt(params.get("page") ?? "", 10);
  const limit = parseInt(params.get("limit") ?? "", 10);
  return {
    page: Number.isFinite(page) && page >= 1 ? page : 1,
    // PostgREST caps a response at 1000 rows anyway; 100 is plenty for a table.
    limit: Number.isFinite(limit) && limit >= 1 ? Math.min(limit, 100) : 10,
  };
}

/** `head: true` fetches no rows at all — only the Content-Range count. */
function count(table: string) {
  return from(table).select("*", { count: "exact", head: true });
}

export async function getDashboardStats() {
  const results = await Promise.all([
    count(TABLES.courses).eq("isActive", true),
    count(TABLES.applications),
    count(TABLES.applications).eq("status", "PENDING"),
    count(TABLES.applications).eq("status", "ACCEPTED"),
    count(TABLES.applications).eq("status", "REJECTED"),
    count(TABLES.applications).eq("isRead", false),
  ]);
  const [
    totalCourses,
    totalApplications,
    pendingApplications,
    acceptedApplications,
    rejectedApplications,
    unreadApplications,
  ] = results.map((result, i) => unwrapCount(result, `admin.dashboard[${i}]`));

  return {
    totalCourses,
    totalApplications,
    unreadApplications,
    applicationsByStatus: {
      pending: pendingApplications,
      accepted: acceptedApplications,
      rejected: rejectedApplications,
    },
    acceptanceRate:
      totalApplications > 0
        ? ((acceptedApplications / totalApplications) * 100).toFixed(1)
        : 0,
  };
}

/** PostgREST returns an aggregate embed as `applications: [{ count: n }]`. */
type CourseWithApplicationCount = Course & { applications?: Array<{ count: number }> };

export async function getAdminCourses(page: number, limit: number) {
  const skip = (page - 1) * limit;
  const result = await from(TABLES.courses)
    .select("*, applications(count)", { count: "exact" })
    .eq("isActive", true)
    .order("createdAt", { ascending: false })
    .range(skip, skip + limit - 1);

  const rows = unwrap<CourseWithApplicationCount[]>(result, "admin.getCourses");
  const total = result.count ?? 0;

  return {
    courses: rows.map(({ applications, ...course }) => ({
      ...course,
      // Prisma's `_count` shape, which the admin panel reads.
      _count: { applications: applications?.[0]?.count ?? 0 },
    })),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getAdminApplications(
  page: number,
  limit: number,
  status?: ApplicationStatus
) {
  const skip = (page - 1) * limit;
  let query = from(TABLES.applications)
    .select("*, course:courses(title, slug)", { count: "exact" })
    .order("createdAt", { ascending: false })
    .range(skip, skip + limit - 1);
  if (status) query = query.eq("status", status);

  const result = await query;
  const applications = unwrap<Application[]>(result, "admin.getApplications");
  const total = result.count ?? 0;

  return {
    applications,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

export async function getRecentActivity() {
  const recent = unwrap<Array<Application & { course: { title: string } | null }>>(
    await from(TABLES.applications)
      .select("*, course:courses(title)")
      .order("createdAt", { ascending: false })
      .limit(5),
    "admin.getRecentActivity"
  );

  return {
    recentApplications: recent.map((app) => ({
      id: app.id,
      applicantName: app.name,
      courseName: app.course?.title || "General Inquiry",
      status: app.status,
      createdAt: app.createdAt,
    })),
  };
}
