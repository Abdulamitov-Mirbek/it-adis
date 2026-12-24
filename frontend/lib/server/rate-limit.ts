import "server-only";
import type { NextRequest } from "next/server";
import { HttpError, clientIp } from "./http";

/**
 * Best-effort, PER-INSTANCE rate limiting.
 *
 * The NestJS API ran as one long-lived process, so its in-memory throttler saw
 * every request. On Vercel each serverless instance has its own memory and
 * instances come and go, so a limit here is enforced per instance only: a
 * determined attacker spread across several warm instances gets several times
 * the budget. It still stops the casual flood and the single-client script,
 * which is what these limits are for. A shared store (Upstash Redis, a
 * Supabase table, Vercel WAF rate-limit rules) is the fix if that ever matters.
 *
 * Limits are the ones from backend/src/config/throttle.ts.
 */

const MINUTE = 60_000;
const HOUR = 3_600_000;

export interface Limit {
  name: string;
  windowMs: number;
  max: number;
}

/** Admin login: request throughput converts directly into guessed passwords. */
export const LOGIN_LIMIT: Limit = { name: "login", windowMs: MINUTE, max: 5 };

/** Public application form: unauthenticated and it writes a row. */
export const APPLICATION_LIMIT: Limit = { name: "application", windowMs: HOUR, max: 5 };

/** Page-view beacon: called on every navigation, so generous but bounded. */
export const ANALYTICS_LIMIT: Limit = { name: "analytics", windowMs: MINUTE, max: 30 };

interface Window {
  count: number;
  resetAt: number;
}

const windows = new Map<string, Window>();

/** Keeps a long-lived instance from accumulating one entry per IP forever. */
const SWEEP_THRESHOLD = 10_000;

function sweep(now: number) {
  for (const [key, window] of windows) {
    if (window.resetAt <= now) windows.delete(key);
  }
}

/**
 * Counts this request against `limit` for the caller's IP and throws a 429
 * once the window is spent.
 */
export function enforceRateLimit(req: NextRequest, limit: Limit): void {
  const now = Date.now();
  if (windows.size > SWEEP_THRESHOLD) sweep(now);

  const key = `${limit.name}:${clientIp(req)}`;
  let window = windows.get(key);
  if (!window || window.resetAt <= now) {
    window = { count: 0, resetAt: now + limit.windowMs };
    windows.set(key, window);
  }

  window.count += 1;
  if (window.count > limit.max) {
    const retryAfter = Math.max(1, Math.ceil((window.resetAt - now) / 1000));
    throw new HttpError(429, "TOO_MANY_REQUESTS", "Too many requests. Try again later.", {
      "Retry-After": String(retryAfter),
    });
  }
}
