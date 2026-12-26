import "server-only";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { NextRequest } from "next/server";
import { ConfigError, HttpError } from "./http";
import { from, unwrap } from "./supabase";
import { TABLES, type AdminUser } from "./types";

/**
 * Admin authentication: bcrypt-checked login, HS256 JWTs signed with
 * JWT_SECRET, and a guard for the admin routes.
 *
 * Tokens are interchangeable with the ones the NestJS API issued (same secret,
 * same algorithm, same `{ email, sub }` payload), so an operator already signed
 * in stays signed in across the switch as long as JWT_SECRET is unchanged.
 */

// ── Secret ──────────────────────────────────────────────────────────────────

/** The values a hurried deploy is most likely to paste in. */
const FORBIDDEN = new Set([
  "itadis-jwt-secret-2026",
  "itadis_admin_2026",
  "secret",
  "changeme",
  "development",
  "production",
]);

const MIN_SECRET_LENGTH = 32;

/**
 * A missing or weak secret must stop the request, never silently degrade into
 * a known one: a forged admin token would sail through every guard.
 */
function jwtKey(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new ConfigError(
      "JWT_SECRET is not set. Generate one with " +
        "`node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"`."
    );
  }
  if (FORBIDDEN.has(secret.toLowerCase())) {
    throw new ConfigError("JWT_SECRET is a placeholder published in this repository.");
  }
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new ConfigError(
      `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters; got ${secret.length}.`
    );
  }
  return new TextEncoder().encode(secret);
}

// ── Lifetime ────────────────────────────────────────────────────────────────

const DURATION = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w|y)?$/i;

const UNIT_SECONDS: Record<string, number> = {
  ms: 0.001,
  s: 1,
  m: 60,
  h: 3600,
  d: 86_400,
  w: 604_800,
  y: 31_557_600,
};

/**
 * JWT_EXPIRES_IN in seconds, default 8 hours. Parsed the way jsonwebtoken
 * read it (through the `ms` package), including its quirk that a bare number
 * in a string means milliseconds. Rejected outright if it is not a duration,
 * rather than silently signing tokens that never expire.
 */
function expiresInSeconds(): number {
  const raw = process.env.JWT_EXPIRES_IN?.trim();
  if (!raw) return 8 * 3600;
  const match = DURATION.exec(raw);
  if (!match) {
    throw new ConfigError(
      `JWT_EXPIRES_IN must be a duration such as "8h", "30m" or "7d"; got "${raw}".`
    );
  }
  const seconds = Number(match[1]) * UNIT_SECONDS[(match[2] ?? "ms").toLowerCase()];
  return Math.max(1, Math.floor(seconds));
}

// ── Login ───────────────────────────────────────────────────────────────────

/**
 * A bcrypt hash of a value nobody can supply, compared against when the email
 * is unknown. Without it an unknown email returns in the time of one database
 * query and a known one costs a bcrypt comparison on top — a measurable
 * difference that tells an attacker which addresses are real admins.
 */
let dummyHash: Promise<string> | null = null;
function getDummyHash(): Promise<string> {
  dummyHash ??= bcrypt.hash("no-such-account-placeholder", 10);
  return dummyHash;
}

export interface LoginResult {
  access_token: string;
  admin: { id: string; email: string; name: string };
}

export async function login(email: string, password: string): Promise<LoginResult> {
  // Read up front so a misconfigured secret fails before any work is done,
  // not after a correct password has been checked.
  const key = jwtKey();
  const ttl = expiresInSeconds();

  const admin = unwrap<AdminUser | null>(
    await from(TABLES.adminUsers).select("*").eq("email", email).maybeSingle(),
    "auth.validateAdmin"
  );

  const hash = admin?.passwordHash ?? (await getDummyHash());
  const passwordMatches = await bcrypt.compare(password, hash);

  if (!admin || !passwordMatches) {
    throw new HttpError(401, "UNAUTHORIZED", "Invalid credentials");
  }

  const access_token = await new SignJWT({ email: admin.email })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(admin.id)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttl)
    .sign(key);

  return {
    access_token,
    admin: { id: admin.id, email: admin.email, name: admin.name },
  };
}

// ── Guard ───────────────────────────────────────────────────────────────────

export interface AdminPrincipal {
  userId: string;
  email: string;
}

const SESSION_EXPIRED = "Session expired. Please sign in again.";

/**
 * Admin-route guard: a valid Bearer token whose subject still exists.
 *
 * The lookup runs on every request rather than trusting the token, so a
 * deleted admin's outstanding token stops working immediately.
 */
export async function requireAdmin(req: NextRequest): Promise<AdminPrincipal> {
  const header = req.headers.get("authorization");
  if (!header) {
    throw new HttpError(401, "UNAUTHORIZED", "Authorization header required");
  }

  const match = /^bearer\s+(\S+)\s*$/i.exec(header);
  if (!match) throw new HttpError(401, "UNAUTHORIZED", SESSION_EXPIRED);

  const key = jwtKey();

  let sub: string | undefined;
  let email: string | undefined;
  try {
    const { payload } = await jwtVerify(match[1], key, { algorithms: ["HS256"] });
    sub = payload.sub;
    email = typeof payload.email === "string" ? payload.email : undefined;
  } catch {
    throw new HttpError(401, "UNAUTHORIZED", SESSION_EXPIRED);
  }
  if (!sub) throw new HttpError(401, "UNAUTHORIZED", SESSION_EXPIRED);

  const admin = unwrap<{ id: string } | null>(
    await from(TABLES.adminUsers).select("id").eq("id", sub).maybeSingle(),
    "auth.jwtValidate"
  );
  if (!admin) throw new HttpError(401, "UNAUTHORIZED", SESSION_EXPIRED);

  return { userId: sub, email: email ?? "" };
}

export async function getProfile(userId: string) {
  const admin = unwrap<Pick<AdminUser, "id" | "email" | "name" | "createdAt"> | null>(
    await from(TABLES.adminUsers)
      .select("id, email, name, createdAt")
      .eq("id", userId)
      .maybeSingle(),
    "auth.getProfile"
  );
  if (!admin) throw new HttpError(401, "UNAUTHORIZED", SESSION_EXPIRED);
  return admin;
}
