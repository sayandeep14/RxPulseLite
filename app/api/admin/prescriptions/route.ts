import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Read-only, system-wide — admin can view every prescription but never create or edit one.
export async function GET() {
  try {
    await ensureSchema();
    await requireAdminSession();
    const prescriptions = await sql`
      SELECT pr.id, pr.diagnosis, pr.created_at, p.name AS patient_name,
        d.name AS doctor_name, d.specialty AS doctor_specialty
      FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      JOIN doctors d ON d.id = pr.doctor_id
      ORDER BY pr.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ prescriptions });
  } catch (err) {
    return handleApiError(err);
  }
}
