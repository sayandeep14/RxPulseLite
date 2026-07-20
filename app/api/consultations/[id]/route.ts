import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { getViewerRole, hasConsultationAccess } from "@/lib/consultation-access";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/consultations/[id]">) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const { id } = await ctx.params;
    const rows = await sql`
      SELECT c.*, p.name AS patient_name, pr.id AS prescription_id
      FROM consultations c
      JOIN patients p ON p.id = c.patient_id
      LEFT JOIN prescriptions pr ON pr.consultation_id = c.id
      WHERE c.id = ${id}
    `;
    if (rows.length === 0) return fail("Consultation not found", 404);
    const consultation = rows[0];
    const viewerRole = await getViewerRole(id, consultation.doctor_id, session.doctorId);
    if (!viewerRole) return fail("Consultation not found", 404);
    return NextResponse.json({ consultation: { ...consultation, viewer_role: viewerRole } });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/consultations/[id]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    const { assessment } = await req.json();
    const allowed = await hasConsultationAccess(id, session.doctorId);
    if (!allowed) return fail("Consultation not found", 404);
    const rows = await sql`
      UPDATE consultations SET assessment = ${JSON.stringify(assessment)}, updated_at = now()
      WHERE id = ${id}
      RETURNING *
    `;
    if (rows.length === 0) return fail("Consultation not found", 404);
    return NextResponse.json({ consultation: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
