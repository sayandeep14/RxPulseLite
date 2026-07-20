import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Inbox of cases referred TO the requesting doctor.
export async function GET() {
  try {
    await ensureSchema();
    const session = await requireSession();
    const referrals = await sql`
      SELECT r.*, p.name AS patient_name, c.doctor_id AS consultation_doctor_id,
        d.name AS referred_by_name, d.specialty AS referred_by_specialty
      FROM consultation_referrals r
      JOIN consultations c ON c.id = r.consultation_id
      JOIN patients p ON p.id = c.patient_id
      JOIN doctors d ON d.id = r.referred_by_doctor_id
      WHERE r.referred_doctor_id = ${session.doctorId}
      ORDER BY
        CASE r.status WHEN 'pending' THEN 0 WHEN 'accepted' THEN 1 ELSE 2 END,
        r.created_at DESC
    `;
    return NextResponse.json({ referrals });
  } catch (err) {
    return handleApiError(err);
  }
}
