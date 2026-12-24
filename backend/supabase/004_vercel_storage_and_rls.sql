-- Storage bucket for teacher photos + row-level security on every table.
--
-- Run after 001-003 when standing up a brand new Supabase project. Safe to
-- re-run: every statement is idempotent.
--
-- Why this file exists: 001-003 record the tables, but the "teacher-photos"
-- bucket was only ever created by backend/src/scripts/seed-teachers.ts, and
-- RLS was never switched on. The site (Next.js on Vercel) talks to Supabase
-- with the SECRET / service_role key only, which bypasses RLS, so enabling it
-- changes nothing for the site — it closes the tables to anyone holding the
-- publishable (anon) key, which is public by design. No policies are added on
-- purpose: nothing but the server should read or write these tables.

-- ── Row-level security ──────────────────────────────────────────────────────

ALTER TABLE "courses"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "applications" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "admin_users"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "teachers"     ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reviews"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "site_content" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "page_views"   ENABLE ROW LEVEL SECURITY;

-- ── The site_content singleton ──────────────────────────────────────────────
-- The API also creates it on first read; inserting it here means the very
-- first page view is a read, not a write. Every other column has a default.

INSERT INTO "site_content" ("id", "updatedAt")
VALUES ('site', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- ── Teacher photo bucket ────────────────────────────────────────────────────
-- Public: headshots on a marketing page are served straight from the storage
-- CDN via their public URL, which needs no SELECT policy on storage.objects.
-- Uploads and deletes go through the server with the secret key, which
-- bypasses storage RLS, so no INSERT/UPDATE/DELETE policies are needed either
-- (and none are wanted: without them nobody with the anon key can write).
-- Limits match the API: 5 MB, JPEG / PNG / WebP.

INSERT INTO storage.buckets ("id", "name", "public", "file_size_limit", "allowed_mime_types")
VALUES (
  'teacher-photos',
  'teacher-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT ("id") DO UPDATE SET
  "public"             = EXCLUDED."public",
  "file_size_limit"    = EXCLUDED."file_size_limit",
  "allowed_mime_types" = EXCLUDED."allowed_mime_types";
