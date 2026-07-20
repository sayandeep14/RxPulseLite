import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, PATIENT_ACCOUNT_SAFE_FIELDS } from "@/lib/db";
import { setPatientSessionCookie } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const { email, password } = await req.json();
    const normalizedEmail = String(email || "").toLowerCase().trim();
    const allowed = await checkRateLimit(`login:patient:${clientIp(req)}:${normalizedEmail}`, 10, 15);
    if (!allowed) return fail("Too many login attempts. Please try again in a few minutes.", 429);
    const rows = await sql`SELECT * FROM patient_accounts WHERE email = ${normalizedEmail}`;
    if (rows.length === 0) return fail("Invalid email or password", 401);
    const account = rows[0];
    const ok = await bcrypt.compare(password, account.password_hash);
    if (!ok) return fail("Invalid email or password", 401);
    if (!account.is_active) return fail("This account has been deactivated. Contact support.", 403);

    await setPatientSessionCookie({ patientAccountId: account.id, email: account.email, name: account.name });
    const safe = await sql`
      SELECT ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)} FROM patient_accounts WHERE id = ${account.id}
    `;
    return NextResponse.json({ patient: safe[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
