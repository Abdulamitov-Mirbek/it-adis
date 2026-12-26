import { NextRequest } from "next/server";
import { login } from "@/lib/server/auth";
import { handle, readJsonObject } from "@/lib/server/http";
import { LOGIN_LIMIT, enforceRateLimit } from "@/lib/server/rate-limit";
import { validate } from "@/lib/server/validate";

/** Admin login → `{ access_token, admin: { id, email, name } }`. */
export async function POST(req: NextRequest) {
  return handle("POST /api/auth/login", async () => {
    enforceRateLimit(req, LOGIN_LIMIT);
    const { email, password } = validate<{ email: string; password: string }>(
      await readJsonObject(req),
      {
        email: { type: "email" },
        password: { type: "string", minLength: 6 },
      }
    );
    return login(email, password);
  });
}
