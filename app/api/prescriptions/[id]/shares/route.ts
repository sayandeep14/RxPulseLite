import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { hasConsultationAccess } from "@/lib/consultation-access";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: RouteContext<"/api/prescriptions/[id]/shares">) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const { id } = await ctx.params;

    const rxRows = await sql`SELECT consultation_id FROM prescriptions WHERE id = ${id}`;
    if (rxRows.length === 0) return fail("Prescription not found", 404);
    const allowed = await hasConsultationAccess(rxRows[0].consultation_id, session.doctorId);
    if (!allowed) return fail("Prescription not found", 404);

    const shares = await sql`
      SELECT id, prescription_id, shared_email, shared_by_type, revoked_at, created_at
      FROM prescription_shares WHERE prescription_id = ${id} ORDER BY created_at DESC
    `;
    return NextResponse.json({ shares });
  } catch (err) {
    return handleApiError(err);
  }
}
