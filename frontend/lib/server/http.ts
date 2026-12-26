import "server-only";
import { NextRequest, NextResponse } from "next/server";

/**
 * Error envelope and request plumbing shared by every route under app/api.
 *
 * The routes used to forward to a NestJS API; they now talk to Supabase
 * themselves. The envelope `{ error: { code, message } }` is what
 * lib/admin-api.ts reads, so every failure here is reported in it.
 */

export type ErrorCode =
  | "UNAUTHORIZED"
  | "BAD_REQUEST"
  | "NOT_FOUND"
  | "PAYLOAD_TOO_LARGE"
  | "TOO_MANY_REQUESTS"
  | "BACKEND_TIMEOUT"
  | "BACKEND_UNREACHABLE"
  | "BACKEND_ERROR";

export interface ApiError {
  error: { code: ErrorCode; message: string };
}

export function apiError(
  code: ErrorCode,
  message: string,
  status: number,
  headers?: HeadersInit
): NextResponse<ApiError> {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

/** Thrown anywhere below a route handler; `handle` turns it into a response. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly headers?: HeadersInit
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/**
 * A required environment variable is missing or unusable. Reported to the
 * client as a plain 500; the specific variable goes to the server log only.
 */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export const badRequest = (message: string) =>
  new HttpError(400, "BAD_REQUEST", message);

export const notFound = (message: string) =>
  new HttpError(404, "NOT_FOUND", message);

/**
 * Runs a route body and serialises the outcome.
 *
 * Success is always 200 with the JSON value, which is what the old proxy
 * returned whatever status the backend chose. Anything that is not an
 * HttpError is logged and answered with a generic 500: the client has no
 * business seeing table names, constraint names or stack traces.
 *
 * `fallback` is for public marketing endpoints only — when the database cannot
 * be read, the site degrades to built-in content instead of breaking. Admin
 * routes must never pass one.
 */
export async function handle(
  label: string,
  run: () => Promise<unknown>,
  fallback?: () => unknown
): Promise<NextResponse> {
  try {
    const data = await run();
    return NextResponse.json(data ?? null, { status: 200 });
  } catch (error) {
    const known = error instanceof HttpError;

    // Client errors are the caller's to fix; a fallback would hide them.
    if (known && error.status < 500) {
      return apiError(error.code, error.message, error.status, error.headers);
    }

    // 5xx HttpErrors were already logged with their detail where they arose.
    if (!known) console.error(`[IT ADIS] ${label} failed:`, error);

    if (fallback) return NextResponse.json(fallback(), { status: 200 });

    if (known) return apiError(error.code, error.message, error.status, error.headers);
    return error instanceof ConfigError
      ? apiError("BACKEND_ERROR", "The server is not configured correctly.", 500)
      : apiError("BACKEND_ERROR", "Internal server error", 500);
  }
}

/**
 * Same cap the Nest API applied to JSON bodies. The largest field anywhere is
 * a 5000-character About text, so 100 kB is generous and still stops a
 * large-payload memory attack.
 */
const MAX_JSON_BYTES = 100 * 1024;

/**
 * Reads and parses a JSON request body.
 *
 * Rejects a body that is not a plain JSON object: every endpoint here takes
 * named fields, and an array or a bare string would otherwise slip past the
 * per-field checks.
 */
export async function readJsonObject(
  req: NextRequest,
  { allowEmpty = false }: { allowEmpty?: boolean } = {}
): Promise<Record<string, unknown>> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_JSON_BYTES) {
    throw new HttpError(413, "PAYLOAD_TOO_LARGE", "Request body is too large");
  }

  let text: string;
  try {
    text = await req.text();
  } catch {
    throw badRequest("Request body must be valid JSON");
  }

  if (Buffer.byteLength(text, "utf8") > MAX_JSON_BYTES) {
    throw new HttpError(413, "PAYLOAD_TOO_LARGE", "Request body is too large");
  }

  if (!text.trim()) {
    if (allowEmpty) return {};
    throw badRequest("Request body must be valid JSON");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw badRequest("Request body must be valid JSON");
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw badRequest("Request body must be a JSON object");
  }
  return parsed as Record<string, unknown>;
}

/**
 * The caller's address, for rate limiting.
 *
 * On Vercel `x-real-ip` and the first `x-forwarded-for` hop are set by the
 * platform edge, not by the client, so they cannot be spoofed to dodge the
 * limiter there. Elsewhere they are only as trustworthy as the proxy in front.
 */
export function clientIp(req: NextRequest): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}
