import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Read-only, system-wide — admin can view every consultation but never create or edit one.
export async function GET() {
  try {
    await ensureSchema();
    await requireAdminSession();
    const consultations = await sql`
      SELECT c.id, c.status, c.initiated_by, c.appointment_status, c.created_at, c.updated_at,
        p.name AS patient_name, d.name AS doctor_name, d.specialty AS doctor_specialty,
        pr.id AS prescription_id
      FROM consultations c
      JOIN patients p ON p.id = c.patient_id
      JOIN doctors d ON d.id = c.doctor_id
      LEFT JOIN prescriptions pr ON pr.consultation_id = c.id
      ORDER BY c.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ consultations });
  } catch (err) {
    return handleApiError(err);
  }
}
