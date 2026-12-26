/**
 * Seeds a Supabase project for the IT ADIS site: the course catalogue, the
 * mentor roster, the site_content row and the teacher-photos bucket.
 *
 *   cd frontend
 *   node scripts/seed.mjs
 *   node scripts/seed.mjs --photo "Bayastan=../photos/bayastan.jpg"
 *   node scripts/seed.mjs --replace-teachers
 *
 * Needs SUPABASE_URL and SUPABASE_SECRET_KEY (see scripts/lib/env.mjs), and
 * the SQL in backend/supabase/001-004 already applied.
 *
 * Safe to re-run: courses are matched by slug and mentors by name, and both are
 * updated in place, so a second run never duplicates anything, never changes a
 * course id (applications point at it) and never discards a photo uploaded
 * through the admin panel. `--replace-teachers` additionally deletes mentors
 * that are not in this file.
 *
 * The admin login is NOT created here — use scripts/create-admin.mjs, which
 * prompts for the password instead of taking it from a variable.
 *
 * Reviews are not seeded: nothing on the site displays them at the moment, and
 * the only ready-made ones in the repository are placeholder testimonials that
 * should not be stored as if they were real.
 *
 * Ported from backend/src/scripts/seed.ts and seed-teachers.ts so a fresh
 * project can be set up without the NestJS backend.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import { check, failWith, nowIso, supabase, supabaseUrl } from "./lib/env.mjs";

const BUCKET = "teacher-photos";

// Slugs must match lib/course-meta.ts and the courseSlug values in
// lib/tech-data.ts, or the courses render without their styling.
const COURSES = [
  {
    slug: "python-development",
    title: "Python Development",
    description:
      "From basics to advanced — data manipulation, automation, web scraping, and building APIs.",
    longDesc:
      "A comprehensive Python course covering OOP, data structures, web scraping, REST APIs with FastAPI, and automation scripts.",
    duration: "4 months",
    level: "BEGINNER",
    price: 35000,
    isFeatured: true,
    order: 1,
    tags: ["Python", "Backend", "Data", "Automation"],
  },
  {
    slug: "javascript-typescript",
    title: "JavaScript & TypeScript",
    description:
      "Master the language of the web. From vanilla JS to modern TypeScript patterns used in production.",
    longDesc:
      "Deep dive into JavaScript fundamentals, ES2024+, async programming, and TypeScript for production apps.",
    duration: "3 months",
    level: "BEGINNER",
    price: 30000,
    isFeatured: true,
    order: 2,
    tags: ["JavaScript", "TypeScript", "Frontend", "Backend"],
  },
  {
    slug: "frontend-development",
    title: "Frontend Development",
    description:
      "React, Next.js, Tailwind CSS, and modern tooling. Build stunning, performant web applications.",
    longDesc:
      "Complete frontend engineering: React, Next.js App Router, Tailwind CSS, state management, testing, Vercel deployment.",
    duration: "5 months",
    level: "INTERMEDIATE",
    price: 45000,
    isFeatured: true,
    order: 3,
    tags: ["React", "Next.js", "TypeScript", "CSS"],
  },
  {
    slug: "vibe-coding",
    title: "Vibe Coding",
    description:
      "AI-assisted coding workflows, prompt engineering for devs, and building fast with LLMs.",
    longDesc: "Learn Cursor, Copilot, Claude, GPT-4 to multiply your development speed 3-10x.",
    duration: "2 months",
    level: "ALL_LEVELS",
    price: 20000,
    isFeatured: false,
    order: 4,
    tags: ["AI", "LLMs", "Productivity", "Vibe Coding"],
  },
  {
    // The site already styles this course (lib/course-meta.ts) and lists a
    // Flutter mentor; the old seed simply never created the row.
    slug: "flutter-development",
    title: "Flutter & Mobile Development",
    description: "Build apps for both phones from a single codebase, and publish them.",
    longDesc:
      "Dart from the ground up, then Flutter widgets, navigation and state management. Network layers, offline storage and testing, finishing with a signed release submitted to the Play Store.",
    duration: "5 months",
    level: "BEGINNER",
    price: 35000,
    isFeatured: true,
    order: 5,
    tags: ["Flutter", "Dart", "Android", "iOS"],
  },
];

/**
 * Bios are Russian and deliberately short: the cards sit in a four-column grid
 * and anything longer misaligns the tag rows. Written as noun phrases, which
 * avoids a gendered past-tense verb for every mentor.
 */
const MENTORS = [
  {
    name: "Bayastan",
    role: "Flutter-разработчик, Middle+",
    bio: "Более 5 лет в мобильной разработке. Flutter и Dart, архитектура приложений, релизы в App Store и Google Play.",
    tags: ["Flutter", "Dart", "Mobile"],
    initials: "BA",
    color: "from-cyan-500 to-sky-700",
    order: 1,
  },
  {
    name: "Adyl",
    role: "Senior Python-разработчик",
    bio: "Более 5 лет в backend-разработке на Python. Чистый код, проектирование сервисов и разбор реальных production-задач.",
    tags: ["Python", "Backend", "Senior"],
    initials: "AD",
    color: "from-green-500 to-emerald-700",
    order: 2,
  },
  {
    name: "Guldana",
    role: "Frontend-разработчик",
    bio: "Более 4 лет во фронтенде. React, Vue и Angular — помогает выбрать инструмент под задачу и не бояться нового фреймворка.",
    tags: ["React", "Vue", "Angular"],
    initials: "GU",
    color: "from-violet-500 to-purple-700",
    order: 3,
  },
  {
    name: "Azamat",
    role: "Full-stack разработчик",
    bio: "Более 4 лет во full-stack разработке. Ведёт студентов от вёрстки до сервера и деплоя готового проекта.",
    tags: ["Full-stack", "Frontend", "Backend"],
    initials: "AZ",
    color: "from-amber-500 to-orange-600",
    order: 4,
  },
  {
    name: "Saltanat",
    role: "Наставник по JavaScript и React",
    bio: "Более 3 лет во фронтенде. JavaScript и React: компонентная архитектура, работа с API и вёрстка под любые экраны.",
    tags: ["JavaScript", "React", "Frontend"],
    initials: "SA",
    color: "from-pink-500 to-rose-700",
    order: 5,
  },
  {
    name: "Erjan",
    role: "Python / AI-разработчик",
    bio: "Более 2 лет в Python-разработке. Django, работа с данными и AI-сервисами, backend для веб-приложений.",
    tags: ["Python", "Django", "AI"],
    initials: "ER",
    color: "from-blue-500 to-blue-700",
    order: 6,
  },
  {
    // Experience deliberately not stated; see backend/src/scripts/seed-teachers.ts.
    name: "Mirbek",
    role: "Full-stack разработчик",
    bio: "Full-stack разработка от вёрстки до сервера. Помогает студентам собрать и опубликовать первый рабочий проект.",
    tags: ["Full-stack", "JavaScript", "Web"],
    initials: "MI",
    color: "from-teal-500 to-teal-700",
    order: 7,
  },
];

const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const USAGE = `
Seeds courses, mentors, the site_content row and the teacher-photos bucket.

  Usage: node scripts/seed.mjs [options]

  Options:
    --photo "Name=path/to/image.jpg"   Upload a mentor's photo (repeatable).
    --replace-teachers                 Delete mentors not listed in this script.
    -h, --help                         Show this message.
`;

function parseArgs(argv) {
  if (argv.includes("-h") || argv.includes("--help")) return null;

  const photos = new Map();
  let replaceTeachers = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--replace-teachers") {
      replaceTeachers = true;
    } else if (arg === "--photo") {
      const pair = argv[++i];
      if (!pair || !pair.includes("=")) {
        throw new Error('--photo expects "Name=path/to/image.jpg"');
      }
      const name = pair.slice(0, pair.indexOf("=")).trim();
      if (!MENTORS.some((mentor) => mentor.name === name)) {
        throw new Error(`--photo: no mentor called "${name}" in this script`);
      }
      photos.set(name, pair.slice(pair.indexOf("=") + 1).trim());
    } else {
      throw new Error(`Unknown argument: ${arg}\n${USAGE}`);
    }
  }

  return { photos, replaceTeachers };
}

async function seedCourses() {
  for (const course of COURSES) {
    const { data: existing, error: findError } = await supabase
      .from("courses")
      .select("id")
      .eq("slug", course.slug)
      .maybeSingle();
    check(`look up course ${course.slug}`, findError);

    if (existing) {
      // Deliberately leaves "id" alone: applications reference it.
      const { error } = await supabase
        .from("courses")
        .update({ ...course, updatedAt: nowIso() })
        .eq("slug", course.slug);
      check(`update course ${course.slug}`, error);
    } else {
      const now = nowIso();
      const { error } = await supabase
        .from("courses")
        .insert({ id: randomUUID(), ...course, isActive: true, createdAt: now, updatedAt: now });
      check(`insert course ${course.slug}`, error);
    }
    console.log(`  ✓ Course: ${course.title}`);
  }
}

async function ensureBucket() {
  const { data: buckets, error } = await supabase.storage.listBuckets();
  check("list storage buckets", error);

  if (buckets?.some((bucket) => bucket.name === BUCKET)) {
    console.log(`  ✓ Bucket ${BUCKET} already exists`);
    return;
  }

  const { error: createError } = await supabase.storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: 4 * 1024 * 1024,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  });
  check(`create bucket ${BUCKET}`, createError);
  console.log(`  ✓ Created public bucket ${BUCKET}`);
}

async function uploadPhoto(teacherId, filePath) {
  const extension = extname(filePath).toLowerCase();
  const contentType = CONTENT_TYPES[extension];
  if (!contentType) {
    throw new Error(`${basename(filePath)}: only .jpg, .png and .webp are supported`);
  }

  const objectPath = `${teacherId}/${randomUUID()}${extension === ".jpeg" ? ".jpg" : extension}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(objectPath, readFileSync(filePath), { contentType, upsert: false });
  check(`upload ${basename(filePath)}`, error);

  return supabase.storage.from(BUCKET).getPublicUrl(objectPath).data.publicUrl;
}

async function seedTeachers(photos, replaceTeachers) {
  for (const mentor of MENTORS) {
    const { data: existing, error: findError } = await supabase
      .from("teachers")
      .select("id, photoUrl")
      .eq("name", mentor.name)
      .maybeSingle();
    check(`look up ${mentor.name}`, findError);

    const id = existing?.id ?? randomUUID();
    const photoPath = photos.get(mentor.name);
    // An existing photo is only replaced when a new file is passed.
    const photoUrl = photoPath ? await uploadPhoto(id, photoPath) : existing?.photoUrl ?? null;

    if (existing) {
      const { error } = await supabase
        .from("teachers")
        .update({ ...mentor, photoUrl, isActive: true, updatedAt: nowIso() })
        .eq("id", id);
      check(`update ${mentor.name}`, error);
    } else {
      const now = nowIso();
      const { error } = await supabase.from("teachers").insert({
        id,
        ...mentor,
        photoUrl,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      check(`insert ${mentor.name}`, error);
    }
    console.log(`  ✓ Mentor: ${mentor.name}${photoPath ? " (photo uploaded)" : ""}`);
  }

  if (replaceTeachers) {
    const keep = MENTORS.map((mentor) => `"${mentor.name}"`).join(",");
    const { data: removed, error } = await supabase
      .from("teachers")
      .delete()
      .not("name", "in", `(${keep})`)
      .select("name");
    check("remove mentors not in this script", error);
    for (const row of removed ?? []) console.log(`  ✓ Removed mentor: ${row.name}`);
  }
}

/** The singleton the API reads; every column but updatedAt has a default. */
async function ensureSiteContent() {
  const { error } = await supabase
    .from("site_content")
    .upsert({ id: "site", updatedAt: nowIso() }, { onConflict: "id", ignoreDuplicates: true });
  check("ensure site_content row", error);
  console.log("  ✓ site_content row present");
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args) {
    console.log(USAGE);
    return;
  }

  console.log(`\n🌱 Seeding ${supabaseUrl}`);
  await seedCourses();
  await ensureBucket();
  await seedTeachers(args.photos, args.replaceTeachers);
  await ensureSiteContent();
  console.log("✅ Seed complete. Create the admin login with: node scripts/create-admin.mjs\n");
}

main().catch((error) => failWith(error instanceof Error ? error.message : String(error)));
