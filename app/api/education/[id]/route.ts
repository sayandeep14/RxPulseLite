import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/education/[id]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    const { degree, institution, start_year, end_year } = await req.json();
    if (!degree || !institution) return fail("Degree and institution are required");

    const rows = await sql`
      UPDATE doctor_education SET degree = ${degree}, institution = ${institution},
        start_year = ${start_year || null}, end_year = ${end_year || null}
      WHERE id = ${id} AND doctor_id = ${session.doctorId}
      RETURNING *
    `;
    if (rows.length === 0) return fail("Not found", 404);
    return NextResponse.json({ education: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/education/[id]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    await sql`DELETE FROM doctor_education WHERE id = ${id} AND doctor_id = ${session.doctorId}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
