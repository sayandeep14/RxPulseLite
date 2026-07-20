import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { hasConsultationAccess } from "@/lib/consultation-access";

export const runtime = "nodejs";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/prescriptions/[id]/shares/[shareId]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id, shareId } = await ctx.params;

    const rxRows = await sql`SELECT consultation_id FROM prescriptions WHERE id = ${id}`;
    if (rxRows.length === 0) return fail("Prescription not found", 404);
    const allowed = await hasConsultationAccess(rxRows[0].consultation_id, session.doctorId);
    if (!allowed) return fail("Prescription not found", 404);

    const rows = await sql`
      UPDATE prescription_shares SET revoked_at = now()
      WHERE id = ${shareId} AND prescription_id = ${id}
      RETURNING id
    `;
    if (rows.length === 0) return fail("Share not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
