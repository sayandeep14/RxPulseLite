import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { UnauthorizedError, ForbiddenError } from "@/lib/session";
import { sql } from "@/lib/db";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const COOKIE_NAME = "rxpulse_patient_session";

// Deliberately a separate cookie/JWT namespace from the doctor session (lib/session.ts) —
// a patient and a doctor can be logged in simultaneously in the same browser, and the two
// account types are otherwise unrelated tables.
export type PatientSession = { patientAccountId: number; email: string; name: string };

export async function getPatientSession(): Promise<PatientSession | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as PatientSession;
  } catch {
    return null;
  }
}

export async function requirePatientSession(): Promise<PatientSession> {
  const session = await getPatientSession();
  if (!session) throw new UnauthorizedError();
  return session;
}

// See requireApprovedSession() in lib/session.ts for the doctor-side rationale — same idea,
// applied to patient accounts. Use for any route that mutates data or spends money; leave
// plain requirePatientSession() on GET routes so browsing still works pre-approval.
export async function requireApprovedPatientSession(): Promise<PatientSession> {
  const session = await requirePatientSession();
  const rows = await sql`SELECT is_active, is_approved FROM patient_accounts WHERE id = ${session.patientAccountId}`;
  if (rows.length === 0) throw new UnauthorizedError();
  if (!rows[0].is_active) throw new ForbiddenError("This account has been deactivated. Contact support.");
  if (!rows[0].is_approved) {
    throw new ForbiddenError("Your account is pending admin approval. You can browse the app, but can't take actions yet.");
  }
  return session;
}

export async function setPatientSessionCookie(session: PatientSession) {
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

export async function clearPatientSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
