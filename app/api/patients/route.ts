import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { isValidEmailFormat, isValidPhoneFormat } from "@/lib/verification";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSchema();
    const session = await requireSession();
    // Includes patients reachable only via an accepted referral — a referred doctor should
    // see the case in their own patient list too, not just via the consultation link.
    const patients = await sql`
      SELECT p.*,
        (SELECT COUNT(*) FROM consultations c WHERE c.patient_id = p.id)::int AS consultation_count,
        (p.doctor_id = ${session.doctorId}) AS is_owner
      FROM patients p
      WHERE p.doctor_id = ${session.doctorId}
        OR p.id IN (
          SELECT c.patient_id FROM consultations c
          JOIN consultation_referrals r ON r.consultation_id = c.id
          WHERE r.referred_doctor_id = ${session.doctorId} AND r.status = 'accepted'
        )
      ORDER BY p.created_at DESC
    `;
    return NextResponse.json({ patients });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { name, age, gender, notes, phone, email } = await req.json();
    if (!name) return fail("Patient name required");
    if (phone && !isValidPhoneFormat(phone)) return fail("Enter a valid phone number, e.g. +14155551234");
    if (email && !isValidEmailFormat(email)) return fail("Enter a valid email address");
    const rows = await sql`
      INSERT INTO patients (doctor_id, name, age, gender, notes, phone, email)
      VALUES (${session.doctorId}, ${name}, ${age || null}, ${gender || null}, ${notes || null},
        ${phone || null}, ${email ? String(email).toLowerCase().trim() : null})
      RETURNING *
    `;
    return NextResponse.json({ patient: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
