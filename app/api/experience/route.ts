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
      SELECT * FROM doctor_experience WHERE doctor_id = ${session.doctorId}
      ORDER BY is_current DESC, start_date DESC NULLS LAST, id DESC
    `;
    return NextResponse.json({ experience: rows });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { role, organization, start_date, end_date, is_current, description } = await req.json();
    if (!role || !organization) return fail("Role and organization are required");

    const rows = await sql`
      INSERT INTO doctor_experience (doctor_id, role, organization, start_date, end_date, is_current, description)
      VALUES (${session.doctorId}, ${role}, ${organization}, ${start_date || null},
        ${is_current ? null : end_date || null}, ${!!is_current}, ${description || null})
      RETURNING *
    `;
    return NextResponse.json({ experience: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
