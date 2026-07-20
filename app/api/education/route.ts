import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSchema();
    const session = await requireSession();
    const rows = await sql`
      SELECT * FROM doctor_education WHERE doctor_id = ${session.doctorId}
      ORDER BY end_year DESC NULLS FIRST, start_year DESC NULLS LAST, id DESC
    `;
    return NextResponse.json({ education: rows });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { degree, institution, start_year, end_year } = await req.json();
    if (!degree || !institution) return fail("Degree and institution are required");

    const rows = await sql`
      INSERT INTO doctor_education (doctor_id, degree, institution, start_year, end_year)
      VALUES (${session.doctorId}, ${degree}, ${institution}, ${start_year || null}, ${end_year || null})
      RETURNING *
    `;
    return NextResponse.json({ education: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
