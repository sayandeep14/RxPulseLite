import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, DOCTOR_SAFE_FIELDS } from "@/lib/db";
import { setSessionCookie } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { generateUsername } from "@/lib/username";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const { email, password } = await req.json();
    const normalizedEmail = String(email || "").toLowerCase().trim();
    // Rate-limit by IP+email together — caps unlimited password guessing against one account
    // without letting a single attacker's IP block out everyone else on a shared network.
    const allowed = await checkRateLimit(`login:doctor:${clientIp(req)}:${normalizedEmail}`, 10, 15);
    if (!allowed) return fail("Too many login attempts. Please try again in a few minutes.", 429);
    const rows = await sql`SELECT * FROM doctors WHERE email = ${normalizedEmail}`;
    if (rows.length === 0) return fail("Invalid email or password", 401);
    const doctor = rows[0];
    const ok = await bcrypt.compare(password, doctor.password_hash);
    if (!ok) return fail("Invalid email or password", 401);
    if (!doctor.is_active) return fail("This account has been deactivated. Contact your administrator.", 403);

    // Accounts created before usernames existed won't have one yet — backfill on login.
    let username = doctor.username as string | null;
    if (!username) {
      for (let attempt = 0; attempt < 5 && !username; attempt++) {
        const candidate = generateUsername(doctor.name) + (attempt > 0 ? String(Math.floor(Math.random() * 100)) : "");
        try {
          await sql`UPDATE doctors SET username = ${candidate} WHERE id = ${doctor.id}`;
          username = candidate;
        } catch {
          /* retry with a new candidate */
        }
      }
    }

    await setSessionCookie({ doctorId: doctor.id, email: doctor.email, name: doctor.name });
    const safe = await sql`SELECT ${sql.unsafe(DOCTOR_SAFE_FIELDS)} FROM doctors WHERE id = ${doctor.id}`;
    return NextResponse.json({ doctor: safe[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
