/**
 * Environment and Supabase bootstrap shared by the scripts in this folder
 * (seed.mjs, create-admin.mjs). Plain Node ESM — no Next, no NestJS, no build.
 *
 * Variables come from the environment, else from frontend/.env.local, else
 * frontend/.env (the files Next itself reads). Run from the frontend folder:
 *
 *   node scripts/seed.mjs
 *
 * A value already in the environment always wins over the files.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function loadEnvFile(name) {
  let raw;
  try {
    raw = readFileSync(join(process.cwd(), name), "utf8");
  } catch {
    return;
  }
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const key = trimmed.slice(0, trimmed.indexOf("=")).replace(/^export\s+/, "").trim();
    let value = trimmed.slice(trimmed.indexOf("=") + 1).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    // No shell expansion, so a key containing `$` survives intact.
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const SUPABASE_URL = process.env.SUPABASE_URL?.trim();
const SUPABASE_KEY = (
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
)?.trim();

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error(
    "\n✗ SUPABASE_URL and SUPABASE_SECRET_KEY must be set " +
      "(in the environment, frontend/.env.local or frontend/.env).\n"
  );
  process.exit(1);
}

/** Service-role client. Bypasses RLS — never expose these scripts to user input. */
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** The project this client writes to, for scripts that announce it. */
export const supabaseUrl = SUPABASE_URL;

export const nowIso = () => new Date().toISOString();

/** Throws rather than letting supabase-js return a silent `{ error }`. */
export function check(context, error) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

/**
 * Not process.exit: by the time a script fails supabase-js holds open sockets,
 * and tearing the process down under them trips a libuv assertion on Windows
 * that replaces the exit code with 127. Setting exitCode and letting the event
 * loop drain reports the failure correctly.
 */
export function failWith(message) {
  console.error(`\n✗ ${message}\n`);
  process.exitCode = 1;
}
