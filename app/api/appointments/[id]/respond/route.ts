import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/appointments/[id]/respond">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    const { action } = await req.json();
    if (action !== "accept" && action !== "decline") return fail("Invalid action");

    const rows = await sql`
      UPDATE consultations SET appointment_status = ${action === "accept" ? "accepted" : "declined"}, updated_at = now()
      WHERE id = ${id} AND doctor_id = ${session.doctorId} AND initiated_by = 'patient'
      RETURNING *
    `;
    if (rows.length === 0) return fail("Appointment not found", 404);
    return NextResponse.json({ consultation: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
