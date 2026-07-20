import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/patient/appointments/[id]">) {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const { id } = await ctx.params;
    const rows = await sql`
      SELECT c.*, p.name AS patient_name, d.name AS doctor_name, d.specialty AS doctor_specialty,
        pr.id AS prescription_id
      FROM consultations c
      JOIN patients p ON p.id = c.patient_id
      JOIN doctors d ON d.id = c.doctor_id
      LEFT JOIN prescriptions pr ON pr.consultation_id = c.id
      WHERE c.id = ${id} AND c.patient_account_id = ${session.patientAccountId}
    `;
    if (rows.length === 0) return fail("Appointment not found", 404);
    return NextResponse.json({ consultation: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
