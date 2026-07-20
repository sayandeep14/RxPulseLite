import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { fail, handleApiError } from "@/lib/api-utils";
import { setAdminSessionCookie } from "@/lib/admin-session";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

// Constant-time comparison — this is the single account that can delete data system-wide,
// so even a timing side-channel on it is worth closing. Pads to equal length first since
// timingSafeEqual throws on mismatched buffer lengths (which would itself leak length info
// via the error path if left uncaught).
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    const expectedUsername = process.env.ADMIN_USERNAME;
    const expectedPassword = process.env.ADMIN_PASSWORD;
    if (!expectedUsername || !expectedPassword) {
      return fail("Admin login isn't configured on this server yet.", 500);
    }
    const allowed = await checkRateLimit(`login:admin:${clientIp(req)}`, 10, 15);
    if (!allowed) return fail("Too many login attempts. Please try again in a few minutes.", 429);
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !safeEqual(username, expectedUsername) ||
      !safeEqual(password, expectedPassword)
    ) {
      return fail("Invalid username or password", 401);
    }
    await setAdminSessionCookie(expectedUsername);
    return NextResponse.json({ admin: { username: expectedUsername } });
  } catch (err) {
    return handleApiError(err);
  }
}
