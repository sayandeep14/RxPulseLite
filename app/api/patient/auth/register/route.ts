import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sql, ensureSchema, PATIENT_ACCOUNT_SAFE_FIELDS } from "@/lib/db";
import { setPatientSessionCookie } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { isValidEmailFormat } from "@/lib/verification";
import { computeAge } from "@/lib/date";

export const runtime = "nodejs";

// See app/api/auth/register/route.ts for the rationale — same guardrail, patient side.
const startsApproved = process.env.KEEP_DISABLED_BY_DEFAULT !== "true";

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const {
      email,
      password,
      name,
      dateOfBirth,
      gender,
      phone,
      bloodGroup,
      allergies,
      currentMedications,
      country,
      city,
      latitude,
      longitude,
    } = await req.json();
    if (!email || !password || !name) return fail("Missing required fields");
    if (!dateOfBirth || !gender) return fail("Date of birth and gender are required");
    if (!isValidEmailFormat(email)) return fail("Enter a valid email address");
    if (String(password).length < 6) return fail("Password must be at least 6 characters");

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await sql`SELECT id FROM patient_accounts WHERE email = ${normalizedEmail}`;
    if (existing.length > 0) return fail("An account with this email already exists");

    const passwordHash = await bcrypt.hash(password, 10);
    const age = computeAge(dateOfBirth);
    const rows = await sql`
      INSERT INTO patient_accounts (
        email, password_hash, name, phone, age, gender, date_of_birth, blood_group, allergies, current_medications,
        country, city, latitude, longitude, is_approved
      )
      VALUES (
        ${normalizedEmail}, ${passwordHash}, ${name}, ${phone || null}, ${age}, ${gender}, ${dateOfBirth},
        ${bloodGroup || null}, ${JSON.stringify(allergies || [])}, ${JSON.stringify(currentMedications || [])},
        ${country || null}, ${city || null}, ${latitude ?? null}, ${longitude ?? null}, ${startsApproved}
      )
      RETURNING ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)}
    `;
    const account = rows[0];
    await setPatientSessionCookie({ patientAccountId: account.id, email: account.email, name: account.name });
    return NextResponse.json({ patient: account });
  } catch (err) {
    return handleApiError(err);
  }
}
