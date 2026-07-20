import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { UnauthorizedError } from "@/lib/session";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const COOKIE_NAME = "rxpulse_admin_session";

// There is deliberately no admin table — a single superuser identity, validated directly
// against ADMIN_USERNAME/ADMIN_PASSWORD env vars. Shorter session lifetime than doctor/patient
// sessions since this account can delete data system-wide.
export type AdminSession = { type: "admin"; username: string };

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as AdminSession;
    if (payload.type !== "admin") return null;
    return payload;
  } catch {
    return null;
  }
}

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

export async function setAdminSessionCookie(username: string) {
  const store = await cookies();
  const token = jwt.sign({ type: "admin", username } as AdminSession, JWT_SECRET, { expiresIn: "8h" });
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function clearAdminSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
