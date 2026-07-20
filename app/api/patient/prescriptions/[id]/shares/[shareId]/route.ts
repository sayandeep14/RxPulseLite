import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession, requireApprovedPatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/patient/prescriptions/[id]/shares/[shareId]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedPatientSession();
    const { id, shareId } = await ctx.params;

    const rxRows = await sql`
      SELECT pr.id FROM prescriptions pr JOIN patients p ON p.id = pr.patient_id
      WHERE pr.id = ${id} AND p.patient_account_id = ${session.patientAccountId}
    `;
    if (rxRows.length === 0) return fail("Prescription not found", 404);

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
