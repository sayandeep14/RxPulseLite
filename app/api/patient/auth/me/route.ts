import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, PATIENT_ACCOUNT_SAFE_FIELDS } from "@/lib/db";
import { requirePatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { computeAge } from "@/lib/date";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const rows = await sql`
      SELECT ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)} FROM patient_accounts WHERE id = ${session.patientAccountId}
    `;
    if (rows.length === 0) return fail("Not found", 404);
    return NextResponse.json({ patient: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const {
      name,
      phone,
      dateOfBirth,
      gender,
      bloodGroup,
      allergies,
      currentMedications,
      country,
      city,
      latitude,
      longitude,
    } = await req.json();
    const age = dateOfBirth ? computeAge(dateOfBirth) : null;
    const rows = await sql`
      UPDATE patient_accounts SET
        name = COALESCE(${name || null}, name),
        phone = ${phone || null},
        age = COALESCE(${age}, age),
        gender = COALESCE(${gender || null}, gender),
        date_of_birth = COALESCE(${dateOfBirth || null}, date_of_birth),
        blood_group = COALESCE(${bloodGroup || null}, blood_group),
        allergies = COALESCE(${allergies ? JSON.stringify(allergies) : null}, allergies),
        current_medications = COALESCE(${currentMedications ? JSON.stringify(currentMedications) : null}, current_medications),
        country = CASE WHEN ${country !== undefined} THEN ${country || null} ELSE country END,
        city = CASE WHEN ${city !== undefined} THEN ${city || null} ELSE city END,
        latitude = CASE WHEN ${latitude !== undefined} THEN ${latitude} ELSE latitude END,
        longitude = CASE WHEN ${longitude !== undefined} THEN ${longitude} ELSE longitude END
      WHERE id = ${session.patientAccountId}
      RETURNING ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)}
    `;
    return NextResponse.json({ patient: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
