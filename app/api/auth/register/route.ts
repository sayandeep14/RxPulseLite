import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, DOCTOR_SAFE_FIELDS } from "@/lib/db";
import { setSessionCookie } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { generateUsername } from "@/lib/username";
import { isValidEmailFormat } from "@/lib/verification";

export const runtime = "nodejs";

// PoC-mode budget guardrail: when set, every newly created account starts unapproved and
// can browse the interface but can't perform any action that spends money (AI calls,
// SMS/email) until an admin approves it — see requireApprovedSession() in lib/session.ts.
const startsApproved = process.env.KEEP_DISABLED_BY_DEFAULT !== "true";

async function insertDoctorWithUniqueUsername(
  email: string,
  passwordHash: string,
  pinHash: string,
  name: string,
  specialty: string,
  location: { country: string | null; city: string | null; latitude: number | null; longitude: number | null; timezone: string | null }
) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const username = generateUsername(name) + (attempt > 0 ? String(Math.floor(Math.random() * 100)) : "");
    try {
      const rows = await sql`
        INSERT INTO doctors (
          email, password_hash, pin_hash, name, specialty, username,
          country, city, latitude, longitude, timezone, is_approved
        )
        VALUES (
          ${email}, ${passwordHash}, ${pinHash}, ${name}, ${specialty}, ${username},
          ${location.country}, ${location.city}, ${location.latitude}, ${location.longitude}, ${location.timezone},
          ${startsApproved}
        )
        RETURNING ${sql.unsafe(DOCTOR_SAFE_FIELDS)}
      `;
      return rows[0];
    } catch (err) {
      const isUniqueViolation = err instanceof Error && "code" in err && (err as { code: string }).code === "23505";
      if (isUniqueViolation && attempt < 4) continue;
      throw err;
    }
  }
  throw new Error("Could not generate a unique username, please try again");
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const { email, password, pin, name, specialty, country, city, latitude, longitude, timezone } = await req.json();
    if (!email || !password || !pin || !name) return fail("Missing required fields");
    if (!isValidEmailFormat(email)) return fail("Enter a valid email address");
    if (String(password).length < 6) return fail("Password must be at least 6 characters");
    if (String(pin).length !== 4) return fail("PIN must be exactly 4 digits");

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await sql`SELECT id FROM doctors WHERE email = ${normalizedEmail}`;
    if (existing.length > 0) return fail("An account with this email already exists");

    const passwordHash = await bcrypt.hash(password, 10);
    const pinHash = await bcrypt.hash(String(pin), 10);
    const doctor = await insertDoctorWithUniqueUsername(
      normalizedEmail,
      passwordHash,
      pinHash,
      name,
      specialty || "General Medicine",
      {
        country: country || null,
        city: city || null,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
        timezone: timezone || null,
      }
    );
    await setSessionCookie({ doctorId: doctor.id, email: doctor.email, name: doctor.name });
    return NextResponse.json({ doctor });
  } catch (err) {
    return handleApiError(err);
  }
}
