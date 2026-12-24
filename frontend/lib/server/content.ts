import "server-only";
import { randomUUID } from "crypto";
import { HttpError, badRequest, notFound } from "./http";
import { db, from, newId, nowIso, unwrap, unwrapCount } from "./supabase";
import {
  TABLES,
  type PageView,
  type Review,
  type SiteContent,
  type Teacher,
} from "./types";
import type { Schema } from "./validate";

/**
 * Admin-managed content: teachers, reviews, the About copy and traffic.
 * Ported from backend/src/content/content.service.ts.
 *
 * Length caps exist because these strings render on the marketing site: an
 * unbounded bio silently breaks the card grid.
 */

// ── Schemas (the class-validator DTOs) ──────────────────────────────────────

export const TEACHER_SCHEMA: Schema = {
  name: { type: "string", minLength: 2, maxLength: 120 },
  role: { type: "string", minLength: 2, maxLength: 160 },
  bio: { type: "string", maxLength: 600 },
  tags: { type: "stringArray", optional: true },
  initials: { type: "string", optional: true, maxLength: 4 },
  // Normally set by the photo upload; null clears it back to initials.
  photoUrl: { type: "string", optional: true, nullable: true, maxLength: 500 },
  color: { type: "string", optional: true, maxLength: 80 },
  order: { type: "int", optional: true },
  isActive: { type: "boolean", optional: true },
};

export const REVIEW_SCHEMA: Schema = {
  name: { type: "string", minLength: 2, maxLength: 120 },
  role: { type: "string", maxLength: 160 },
  text: { type: "string", minLength: 10, maxLength: 1000 },
  stars: { type: "int", optional: true, min: 1, max: 5 },
  course: { type: "string", maxLength: 160 },
  initials: { type: "string", optional: true, maxLength: 4 },
  color: { type: "string", optional: true, maxLength: 80 },
  order: { type: "int", optional: true },
  isPublished: { type: "boolean", optional: true },
};

export const SITE_CONTENT_SCHEMA: Schema = {
  aboutTitle: { type: "string", optional: true, maxLength: 200 },
  aboutBody: { type: "string", optional: true, maxLength: 5000 },
  statStudents: { type: "int", optional: true, min: 0 },
  statEmployed: { type: "int", optional: true, min: 0, max: 100 },
  statYears: { type: "int", optional: true, min: 0 },
  contactEmail: { type: "email", optional: true },
  contactPhone: { type: "string", optional: true, maxLength: 60 },
  contactAddress: { type: "string", optional: true, maxLength: 200 },
};

export const PAGE_VIEW_SCHEMA: Schema = {
  path: { type: "string", maxLength: 300 },
  locale: { type: "string", optional: true, maxLength: 10 },
  referrer: { type: "string", optional: true, maxLength: 300 },
  // Random id from the visitor's sessionStorage. Never an IP or a cookie.
  visitorId: { type: "string", maxLength: 64 },
};

export type TeacherInput = Partial<
  Pick<
    Teacher,
    "name" | "role" | "bio" | "tags" | "initials" | "photoUrl" | "color" | "order" | "isActive"
  >
>;
export type ReviewInput = Partial<
  Pick<
    Review,
    "name" | "role" | "text" | "stars" | "course" | "initials" | "color" | "order" | "isPublished"
  >
>;
export type SiteContentInput = Partial<
  Omit<SiteContent, "id" | "updatedAt">
>;
export type PageViewInput = Pick<PageView, "path" | "visitorId"> &
  Partial<Pick<PageView, "locale" | "referrer">>;

/** Fallback initials so the admin form never forces the field. */
function initialsFrom(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * A PostgREST update or delete that matches nothing succeeds with zero rows,
 * which `.single()` turns into an opaque 500. Checking first gives a 404.
 */
async function assertExists(model: "teacher" | "review", id: string): Promise<void> {
  const table = model === "teacher" ? TABLES.teachers : TABLES.reviews;
  const found = unwrap<{ id: string } | null>(
    await from(table).select("id").eq("id", id).maybeSingle(),
    `content.assertExists.${model}`
  );
  if (!found) throw notFound(`No ${model} with id ${id}`);
}

// ── Teachers ────────────────────────────────────────────────────────────────

/** Public listing: active only, in display order. */
export async function findPublicTeachers(): Promise<Teacher[]> {
  return unwrap<Teacher[]>(
    await from(TABLES.teachers)
      .select("*")
      .eq("isActive", true)
      .order("order", { ascending: true })
      .order("createdAt", { ascending: true }),
    "content.findPublicTeachers"
  );
}

/** Admin listing: everything, archived included. */
export async function findAllTeachers(): Promise<Teacher[]> {
  return unwrap<Teacher[]>(
    await from(TABLES.teachers)
      .select("*")
      .order("order", { ascending: true })
      .order("createdAt", { ascending: true }),
    "content.findAllTeachers"
  );
}

export async function createTeacher(input: TeacherInput): Promise<Teacher> {
  const now = nowIso();
  return unwrap<Teacher>(
    await from(TABLES.teachers)
      .insert({
        id: newId(),
        ...input,
        tags: input.tags ?? [],
        initials: input.initials || initialsFrom(input.name ?? ""),
        createdAt: now,
        updatedAt: now,
      })
      .select()
      .single(),
    "content.createTeacher"
  );
}

export async function updateTeacher(id: string, input: TeacherInput): Promise<Teacher> {
  await assertExists("teacher", id);
  return unwrap<Teacher>(
    await from(TABLES.teachers)
      .update({
        ...input,
        // Keep initials in step with a renamed teacher unless set explicitly.
        ...(input.name && !input.initials ? { initials: initialsFrom(input.name) } : {}),
        updatedAt: nowIso(),
      })
      .eq("id", id)
      .select()
      .single(),
    "content.updateTeacher"
  );
}

export async function removeTeacher(id: string): Promise<Teacher> {
  await assertExists("teacher", id);
  const removed = unwrap<Teacher>(
    await from(TABLES.teachers).delete().eq("id", id).select().single(),
    "content.removeTeacher"
  );
  // The row held the only pointer to the headshot; without this the bucket
  // accumulates orphans nobody can find again.
  if (removed.photoUrl) await deletePhotoObject(removed.photoUrl);
  return removed;
}

// ── Teacher photos ──────────────────────────────────────────────────────────

/**
 * Public bucket: headshots on a marketing page are served straight from the
 * storage CDN rather than through signed URLs minted on every page load.
 * Created by backend/supabase/004_vercel_storage_and_rls.sql.
 */
export const PHOTO_BUCKET = "teacher-photos";

const PHOTO_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * 4 MB. A headshot is well under this; anything larger is a mistake. Kept
 * below Vercel's 4.5 MB request-body ceiling so the limit the admin sees is
 * the one that actually applies.
 */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export async function uploadTeacherPhoto(id: string, file: File): Promise<Teacher> {
  await assertExists("teacher", id);

  const extension = PHOTO_EXTENSIONS[file.type];
  if (!extension) {
    throw badRequest(`Unsupported image type "${file.type}". Use JPEG, PNG or WebP.`);
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw badRequest(
      `Image is ${(file.size / 1024 / 1024).toFixed(1)} MB; the limit is 4 MB.`
    );
  }

  const existing = unwrap<Teacher>(
    await from(TABLES.teachers).select("*").eq("id", id).single(),
    "content.uploadTeacherPhoto.load"
  );

  // Random suffix rather than a fixed `${id}.jpg`: the bucket is public and
  // CDN-cached, so reusing a path leaves viewers on the previous photo.
  const objectPath = `${id}/${randomUUID()}.${extension}`;
  const storage = db().storage.from(PHOTO_BUCKET);

  const { error: uploadError } = await storage.upload(
    objectPath,
    new Uint8Array(await file.arrayBuffer()),
    { contentType: file.type, upsert: false }
  );
  if (uploadError) {
    console.error(`[IT ADIS] content.uploadTeacherPhoto.store failed: ${uploadError.message}`);
    throw new HttpError(500, "BACKEND_ERROR", "Could not store the image.");
  }

  const { data: publicUrl } = storage.getPublicUrl(objectPath);

  const updated = unwrap<Teacher>(
    await from(TABLES.teachers)
      .update({ photoUrl: publicUrl.publicUrl, updatedAt: nowIso() })
      .eq("id", id)
      .select()
      .single(),
    "content.uploadTeacherPhoto.save"
  );

  // Only once the row points at the new object, so a failed update never
  // leaves the teacher referencing a deleted image.
  if (existing.photoUrl) await deletePhotoObject(existing.photoUrl);

  return updated;
}

/**
 * Best-effort removal of a stored object, given its public URL. Never throws:
 * a leftover image is untidy, but failing the operation that triggered it
 * would be worse.
 */
async function deletePhotoObject(publicUrl: string): Promise<void> {
  const marker = `/${PHOTO_BUCKET}/`;
  const index = publicUrl.indexOf(marker);
  if (index === -1) return;

  const objectPath = publicUrl.slice(index + marker.length).split("?")[0];
  if (!objectPath) return;

  try {
    const { error } = await db()
      .storage.from(PHOTO_BUCKET)
      .remove([decodeURIComponent(objectPath)]);
    if (error) {
      console.warn(`[IT ADIS] Could not remove old teacher photo ${objectPath}: ${error.message}`);
    }
  } catch (error) {
    console.warn(`[IT ADIS] Could not remove old teacher photo ${objectPath}:`, error);
  }
}

// ── Reviews ─────────────────────────────────────────────────────────────────

export async function findPublicReviews(): Promise<Review[]> {
  return unwrap<Review[]>(
    await from(TABLES.reviews)
      .select("*")
      .eq("isPublished", true)
      .order("order", { ascending: true })
      .order("createdAt", { ascending: false }),
    "content.findPublicReviews"
  );
}

export async function findAllReviews(): Promise<Review[]> {
  return unwrap<Review[]>(
    await from(TABLES.reviews)
      .select("*")
      .order("order", { ascending: true })
      .order("createdAt", { ascending: false }),
    "content.findAllReviews"
  );
}

export async function createReview(input: ReviewInput): Promise<Review> {
  const now = nowIso();
  return unwrap<Review>(
    await from(TABLES.reviews)
      .insert({
        id: newId(),
        ...input,
        initials: input.initials || initialsFrom(input.name ?? ""),
        createdAt: now,
        updatedAt: now,
      })
      .select()
      .single(),
    "content.createReview"
  );
}

export async function updateReview(id: string, input: ReviewInput): Promise<Review> {
  await assertExists("review", id);
  return unwrap<Review>(
    await from(TABLES.reviews)
      .update({
        ...input,
        ...(input.name && !input.initials ? { initials: initialsFrom(input.name) } : {}),
        updatedAt: nowIso(),
      })
      .eq("id", id)
      .select()
      .single(),
    "content.updateReview"
  );
}

export async function removeReview(id: string): Promise<Review> {
  await assertExists("review", id);
  return unwrap<Review>(
    await from(TABLES.reviews).delete().eq("id", id).select().single(),
    "content.removeReview"
  );
}

// ── Site content ────────────────────────────────────────────────────────────

/**
 * The singleton row, created on first read so neither the admin panel nor the
 * public site has to handle "not configured yet". Read-then-create rather than
 * a plain upsert, so a page load never rewrites `updatedAt`.
 */
export async function getSiteContent(): Promise<SiteContent> {
  const existing = unwrap<SiteContent | null>(
    await from(TABLES.siteContent).select("*").eq("id", "site").maybeSingle(),
    "content.getSiteContent"
  );
  if (existing) return existing;

  // Every other column has a database default. Upsert so two simultaneous
  // first reads cannot collide on the primary key.
  return unwrap<SiteContent>(
    await from(TABLES.siteContent)
      .upsert({ id: "site", updatedAt: nowIso() }, { onConflict: "id" })
      .select()
      .single(),
    "content.createSiteContent"
  );
}

export async function updateSiteContent(input: SiteContentInput): Promise<SiteContent> {
  return unwrap<SiteContent>(
    await from(TABLES.siteContent)
      .upsert({ id: "site", ...input, updatedAt: nowIso() }, { onConflict: "id" })
      .select()
      .single(),
    "content.updateSiteContent"
  );
}

// ── Analytics ───────────────────────────────────────────────────────────────

export async function trackPageView(input: PageViewInput): Promise<void> {
  unwrap(
    await from(TABLES.pageViews).insert({ id: newId(), ...input }),
    "content.trackPageView"
  );
}

/** PostgREST caps one response at 1000 rows, so pages are read in that size. */
const ANALYTICS_PAGE_SIZE = 1000;
/** Ceiling on how much a single dashboard load may pull back. */
const ANALYTICS_MAX_ROWS = 50_000;

type ViewRow = Pick<PageView, "path" | "visitorId" | "createdAt">;

async function pageViewsSince(since: Date): Promise<ViewRow[]> {
  const rows: ViewRow[] = [];
  for (let start = 0; start < ANALYTICS_MAX_ROWS; start += ANALYTICS_PAGE_SIZE) {
    const batch = unwrap<ViewRow[]>(
      await from(TABLES.pageViews)
        .select("path, visitorId, createdAt")
        .gte("createdAt", since.toISOString())
        .order("createdAt", { ascending: true })
        .range(start, start + ANALYTICS_PAGE_SIZE - 1),
      "content.analytics.pageViews"
    );
    rows.push(...batch);
    if (batch.length < ANALYTICS_PAGE_SIZE) break;
  }
  return rows;
}

/**
 * Traffic summary for the admin dashboard. "Visitors" counts distinct
 * per-session random ids, so the same person returning tomorrow counts twice.
 * Rows in the window are pulled back (three narrow columns) and bucketed here,
 * capped at ANALYTICS_MAX_ROWS; past that the figures under-report rather than
 * the dashboard hanging.
 */
export async function getAnalytics(days: number) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [totalViews, rows] = await Promise.all([
    from(TABLES.pageViews)
      .select("*", { count: "exact", head: true })
      .then((result) => unwrapCount(result, "content.analytics.totalViews")),
    pageViewsSince(since),
  ]);

  const visitors = new Set<string>();
  const pageCounts = new Map<string, number>();
  const dayCounts = new Map<string, number>();
  let viewsToday = 0;

  for (const row of rows) {
    visitors.add(row.visitorId);
    pageCounts.set(row.path, (pageCounts.get(row.path) ?? 0) + 1);
    if (new Date(row.createdAt) >= startOfToday) viewsToday++;
    // ISO date prefix — the same bucketing date_trunc('day', ...) gave in UTC.
    const day = row.createdAt.slice(0, 10);
    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
  }

  return {
    totalViews,
    viewsInRange: rows.length,
    viewsToday,
    visitors: visitors.size,
    days,
    topPages: [...pageCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([path, views]) => ({ path, views })),
    daily: [...dayCounts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, views]) => ({ date, views })),
  };
}

/** `?days=` clamped so a hand-edited query cannot ask for an unbounded scan. */
export function parseDays(raw: string | null): number {
  const parsed = raw ? parseInt(raw, 10) : 30;
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), 365) : 30;
}

// ── Public stats ────────────────────────────────────────────────────────────

export async function getPublicStats() {
  const [totalApplications, activeCourses] = await Promise.all([
    from(TABLES.applications)
      .select("*", { count: "exact", head: true })
      .then((result) => unwrapCount(result, "public.totalApplications")),
    from(TABLES.courses)
      .select("*", { count: "exact", head: true })
      .eq("isActive", true)
      .then((result) => unwrapCount(result, "public.activeCourses")),
  ]);

  const siteContent = await getSiteContent();

  return {
    // Admin-managed, with the old estimate as the floor so the number never
    // reads lower than the applications actually received.
    students: Math.max(siteContent.statStudents, totalApplications * 3),
    employed: siteContent.statEmployed,
    // Always computed: a stored count drifts the moment a course is archived.
    courses: activeCourses,
    years: siteContent.statYears,
  };
}
