import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Patient-initiated consultations for this doctor — the "appointments inbox".
export async function GET() {
  try {
    await ensureSchema();
    const session = await requireSession();
    const appointments = await sql`
      SELECT c.*, p.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender,
        pr.id AS prescription_id
      FROM consultations c
      JOIN patients p ON p.id = c.patient_id
      LEFT JOIN prescriptions pr ON pr.consultation_id = c.id
      WHERE c.doctor_id = ${session.doctorId} AND c.initiated_by = 'patient'
      ORDER BY
        CASE c.appointment_status WHEN 'pending' THEN 0 WHEN 'accepted' THEN 1 ELSE 2 END,
        c.created_at DESC
    `;
    return NextResponse.json({ appointments });
  } catch (err) {
    return handleApiError(err);
  }
}
