import "server-only";

/**
 * Row shapes for the Supabase (Postgres) tables, carried over from the NestJS
 * API (backend/src/supabase/types.ts).
 *
 *   * Column names are camelCase in the database (they were created by Prisma,
 *     which quotes identifiers), while table names are snake_case. PostgREST
 *     matches on the exact spelling, so `isActive` is right and `is_active`
 *     silently returns nothing.
 *   * `id` and `updatedAt` have NO database default. Every insert here must
 *     supply both — see `newId()` and `nowIso()` in supabase.ts.
 */

export const APPLICATION_STATUSES = ["PENDING", "REVIEWING", "ACCEPTED", "REJECTED"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const COURSE_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"] as const;
export type CourseLevel = (typeof COURSE_LEVELS)[number];

/** Table names, so a typo is a compile error rather than a 404 from PostgREST. */
export const TABLES = {
  courses: "courses",
  applications: "applications",
  adminUsers: "admin_users",
  teachers: "teachers",
  reviews: "reviews",
  siteContent: "site_content",
  pageViews: "page_views",
  branches: "branches",
} as const;

export interface Course {
  id: string;
  slug: string;
  title: string;
  description: string;
  longDesc: string | null;
  duration: string;
  level: CourseLevel;
  price: number;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  age: number | null;
  city: string | null;
  program: string;
  status: ApplicationStatus;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
  courseId: string | null;
}

export interface AdminUser {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Teacher {
  id: string;
  name: string;
  role: string;
  bio: string;
  tags: string[];
  initials: string;
  /** Public Supabase Storage URL. Null falls back to the initials badge. */
  photoUrl: string | null;
  color: string;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  name: string;
  role: string;
  text: string;
  stars: number;
  course: string;
  initials: string;
  color: string;
  order: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SiteContent {
  id: string;
  aboutTitle: string;
  aboutBody: string;
  statStudents: number;
  statEmployed: number;
  statYears: number;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  updatedAt: string;
}

export interface PageView {
  id: string;
  path: string;
  locale: string | null;
  referrer: string | null;
  visitorId: string;
  createdAt: string;
}
