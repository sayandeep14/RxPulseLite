import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/experience/[id]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    const { role, organization, start_date, end_date, is_current, description } = await req.json();
    if (!role || !organization) return fail("Role and organization are required");

    const rows = await sql`
      UPDATE doctor_experience SET
        role = ${role}, organization = ${organization}, start_date = ${start_date || null},
        end_date = ${is_current ? null : end_date || null}, is_current = ${!!is_current},
        description = ${description || null}
      WHERE id = ${id} AND doctor_id = ${session.doctorId}
      RETURNING *
    `;
    if (rows.length === 0) return fail("Not found", 404);
    return NextResponse.json({ experience: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/experience/[id]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    await sql`DELETE FROM doctor_experience WHERE id = ${id} AND doctor_id = ${session.doctorId}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
