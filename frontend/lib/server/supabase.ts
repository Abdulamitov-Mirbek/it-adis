import "server-only";
import { randomUUID } from "crypto";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { ConfigError, HttpError } from "./http";

/**
 * The server-side Supabase client every API route shares.
 *
 * It uses the SECRET (service_role) key, which bypasses row-level security, so
 * this module must never reach the browser: the `server-only` import above
 * turns any client-side import into a build error, and the key is read from a
 * variable without the NEXT_PUBLIC_ prefix, so Next never inlines it into a
 * client bundle either.
 */

/**
 * Per-request ceilings. A fetch to an unreachable host otherwise hangs until
 * the platform kills the function, which left the admin panel spinning. Storage
 * uploads carry an image, so they get more room than a PostgREST query.
 */
const DB_TIMEOUT_MS = 10_000;
const STORAGE_TIMEOUT_MS = 30_000;

function timedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const timeout = AbortSignal.timeout(
    url.includes("/storage/v1/") ? STORAGE_TIMEOUT_MS : DB_TIMEOUT_MS
  );
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  // no-store: these are live reads of mutable rows, never something for Next's
  // fetch cache to hold on to.
  return fetch(input, { ...init, signal, cache: "no-store" });
}

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL?.trim();
  // SUPABASE_SECRET_KEY is the current name; SUPABASE_SERVICE_ROLE_KEY is the
  // older one some dashboards still show. Accept either.
  const key = (
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  )?.trim();

  if (!url) {
    throw new ConfigError(
      "SUPABASE_URL is not set. Copy it from Supabase -> Project Settings -> API."
    );
  }
  if (!key) {
    throw new ConfigError(
      "SUPABASE_SECRET_KEY is not set. Copy the secret (service_role) key from " +
        "Supabase -> Project Settings -> API keys. Server environment only."
    );
  }

  client = createClient(url, key, {
    auth: {
      // No end-user sessions: admins authenticate with this app's own JWTs.
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: timedFetch },
  });
  return client;
}

/** Shorthand so services read like `from(TABLES.courses)`. */
export function from(table: string) {
  return db().from(table);
}

/**
 * Primary keys are plain TEXT with no database default (Prisma used to make
 * cuids client-side). A UUID sits happily alongside the old cuids.
 */
export function newId(): string {
  return randomUUID();
}

/** `updatedAt` was Prisma's `@updatedAt`; nothing sets it in the database. */
export function nowIso(): string {
  return new Date().toISOString();
}

interface PostgrestLikeError {
  message: string;
  code?: string;
}

/**
 * The error a failed query becomes.
 *
 * supabase-js reports a transport failure (DNS, refused connection, timeout)
 * as an ordinary `{ error }` with HTTP status 0. That is the "server is down"
 * case the admin UI shows differently from a bad query, so it gets its own
 * code. Either way the detail is logged here and not returned: the client has
 * no business seeing table or constraint names.
 */
function dbError(context: string, error: PostgrestLikeError, status?: number): HttpError {
  console.error(
    `[IT ADIS] ${context} failed: ${error.message}` + (error.code ? ` (${error.code})` : "")
  );
  if (status === 0) {
    const timedOut = /timeout|abort/i.test(error.message);
    return timedOut
      ? new HttpError(504, "BACKEND_TIMEOUT", "The database took too long to respond.")
      : new HttpError(503, "BACKEND_UNREACHABLE", "Could not reach the database.");
  }
  return new HttpError(500, "BACKEND_ERROR", "Database request failed");
}

/**
 * Turns a PostgREST response into a value or an exception.
 *
 * supabase-js never throws — it returns `{ data, error }` — so an unchecked
 * call quietly yields `null` and the failure surfaces somewhere unrelated.
 */
export function unwrap<T>(
  result: { data: unknown; error: PostgrestLikeError | null; status?: number },
  context: string
): T {
  if (result.error) throw dbError(context, result.error, result.status);
  return result.data as T;
}

/** Same, for `{ count }` responses from a head request. */
export function unwrapCount(
  result: { count: number | null; error: PostgrestLikeError | null; status?: number },
  context: string
): number {
  if (result.error) throw dbError(context, result.error, result.status);
  return result.count ?? 0;
}
