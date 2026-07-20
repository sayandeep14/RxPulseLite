import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, DOCTOR_PUBLIC_FIELDS } from "@/lib/db";
import { requirePatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/patient/doctors/[id]">) {
  try {
    await ensureSchema();
    await requirePatientSession();
    const { id } = await ctx.params;

    const rows = await sql`SELECT ${sql.unsafe(DOCTOR_PUBLIC_FIELDS)} FROM doctors WHERE id = ${id}`;
    if (rows.length === 0) return fail("Doctor not found", 404);

    const education = await sql`
      SELECT * FROM doctor_education WHERE doctor_id = ${id}
      ORDER BY end_year DESC NULLS FIRST, start_year DESC NULLS LAST, id DESC
    `;
    const experience = await sql`
      SELECT * FROM doctor_experience WHERE doctor_id = ${id}
      ORDER BY is_current DESC, start_date DESC NULLS LAST, id DESC
    `;

    return NextResponse.json({ doctor: { ...rows[0], education, experience } });
  } catch (err) {
    return handleApiError(err);
  }
}
