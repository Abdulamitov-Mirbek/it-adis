import "server-only";
import { badRequest } from "./http";

/**
 * Request-body validation, mirroring the class-validator DTOs the NestJS API
 * used (whitelist + forbidNonWhitelisted).
 *
 * Semantics kept from there:
 *   * A field the schema does not name is an error, not silently dropped —
 *     a client posting `isAdmin` or `status` where it is not accepted should
 *     fail loudly.
 *   * An optional field may be absent, `undefined` or `null` (that is what
 *     @IsOptional allows); a present value is checked. Note that an empty
 *     string is a present value, exactly as before.
 *   * Lengths are counted in UTF-16 code units, as class-validator does.
 *
 * Messages name the field and the rule, never the rejected value.
 */

type Base = { optional?: boolean; nullable?: boolean };

export type Rule =
  | (Base & { type: "string"; minLength?: number; maxLength?: number })
  | (Base & { type: "email" })
  | (Base & { type: "int"; min?: number; max?: number })
  | (Base & { type: "number"; min?: number; max?: number })
  | (Base & { type: "httpUrl"; maxLength?: number })
  | (Base & { type: "boolean" })
  | (Base & { type: "stringArray" })
  | (Base & { type: "enum"; values: readonly string[] });

export type Schema = Record<string, Rule>;

/**
 * Close to validator.js's isEmail with its default options (what @IsEmail
 * uses): a local part without spaces or the specials it forbids, at most 64
 * characters, and a dotted domain ending in an alphabetic TLD.
 */
const EMAIL_RE =
  /^[^\s@"(),:;<>[\\\]]{1,64}@(?=.{1,253}$)(?:[a-z0-9\u00a1-\uffff](?:[a-z0-9\u00a1-\uffff-]{0,61}[a-z0-9\u00a1-\uffff])?\.)+[a-z\u00a1-\uffff]{2,63}$/i;

export function isEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 320 && EMAIL_RE.test(value);
}

function check(field: string, rule: Rule, value: unknown): string | null {
  switch (rule.type) {
    case "string": {
      if (typeof value !== "string") return `${field} must be a string`;
      if (rule.minLength !== undefined && value.length < rule.minLength) {
        return `${field} must be longer than or equal to ${rule.minLength} characters`;
      }
      if (rule.maxLength !== undefined && value.length > rule.maxLength) {
        return `${field} must be shorter than or equal to ${rule.maxLength} characters`;
      }
      return null;
    }
    case "email":
      return isEmail(value) ? null : `${field} must be an email`;
    case "httpUrl": {
      // The value becomes an href on the public site, so only http(s): a
      // "javascript:" link must never get that far.
      if (typeof value !== "string" || !/^https?:\/\//i.test(value) || !URL.canParse(value)) {
        return `${field} must be a link starting with http:// or https://`;
      }
      if (rule.maxLength !== undefined && value.length > rule.maxLength) {
        return `${field} must be shorter than or equal to ${rule.maxLength} characters`;
      }
      return null;
    }
    case "int":
    case "number": {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        return `${field} must be a number`;
      }
      if (rule.type === "int" && !Number.isInteger(value)) {
        return `${field} must be an integer number`;
      }
      if (rule.min !== undefined && value < rule.min) {
        return `${field} must not be less than ${rule.min}`;
      }
      if (rule.max !== undefined && value > rule.max) {
        return `${field} must not be greater than ${rule.max}`;
      }
      return null;
    }
    case "boolean":
      return typeof value === "boolean" ? null : `${field} must be a boolean value`;
    case "stringArray":
      return Array.isArray(value) && value.every((item) => typeof item === "string")
        ? null
        : `${field} must be an array of strings`;
    case "enum":
      return typeof value === "string" && rule.values.includes(value)
        ? null
        : `${field} must be one of the following values: ${rule.values.join(", ")}`;
  }
}

/**
 * Validates `body` against `schema` and returns only the schema's fields that
 * are present. Throws a 400 listing every problem at once.
 *
 * `partial` makes every field optional — the PATCH variant of a create DTO,
 * which is what Nest's PartialType produced.
 */
export function validate<T>(
  body: Record<string, unknown>,
  schema: Schema,
  { partial = false }: { partial?: boolean } = {}
): T {
  const problems: string[] = [];
  const out: Record<string, unknown> = {};

  for (const key of Object.keys(body)) {
    if (!Object.prototype.hasOwnProperty.call(schema, key)) {
      problems.push(`property ${key} should not exist`);
    }
  }

  for (const [field, rule] of Object.entries(schema)) {
    const present = Object.prototype.hasOwnProperty.call(body, field);
    const value = body[field];

    if (value === undefined || value === null) {
      if (value === null && rule.nullable) {
        out[field] = null;
        continue;
      }
      if (rule.optional || partial) {
        // @IsOptional lets null through unchecked; keep it so the update
        // behaves as it did (the column decides whether null is acceptable).
        if (present && value === null) out[field] = null;
        continue;
      }
      problems.push(`${field} should not be empty`);
      continue;
    }

    const problem = check(field, rule, value);
    if (problem) problems.push(problem);
    else out[field] = value;
  }

  if (problems.length) throw badRequest(problems.join(", "));
  return out as T;
}
