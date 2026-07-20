import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { sql } from "@/lib/db";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const COOKIE_NAME = "rxpulse_session";

export type Session = { doctorId: number; email: string; name: string };

export class UnauthorizedError extends Error {
  constructor(message = "Not authenticated") {
    super(message);
  }
}

// Distinct from UnauthorizedError (no/invalid session) — this is a valid, logged-in account
// that isn't allowed to perform the requested action right now.
export class ForbiddenError extends Error {
  constructor(message = "Not allowed") {
    super(message);
  }
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as Session;
  } catch {
    return null;
  }
}

export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

// Use this instead of requireSession() for any route that mutates data or spends money
// (AI calls, SMS/email sends, etc.) — a valid session alone isn't enough once
// KEEP_DISABLED_BY_DEFAULT is on, since new accounts start unapproved and must be able to log
// in and browse the interface without being able to actually do anything costly yet. Read-only
// GET routes should keep using plain requireSession() so "looking at the interface" still works
// for an unapproved account.
export async function requireApprovedSession(): Promise<Session> {
  const session = await requireSession();
  const rows = await sql`SELECT is_active, is_approved FROM doctors WHERE id = ${session.doctorId}`;
  if (rows.length === 0) throw new UnauthorizedError();
  if (!rows[0].is_active) throw new ForbiddenError("This account has been deactivated. Contact your administrator.");
  if (!rows[0].is_approved) {
    throw new ForbiddenError("Your account is pending admin approval. You can browse the app, but can't take actions yet.");
  }
  return session;
}

export async function setSessionCookie(session: Session) {
  const store = await cookies();
  const token = jwt.sign(session, JWT_SECRET, { expiresIn: "30d" });
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
