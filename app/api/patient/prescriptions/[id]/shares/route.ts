import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: RouteContext<"/api/patient/prescriptions/[id]/shares">) {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const { id } = await ctx.params;

    const rxRows = await sql`
      SELECT pr.id FROM prescriptions pr JOIN patients p ON p.id = pr.patient_id
      WHERE pr.id = ${id} AND p.patient_account_id = ${session.patientAccountId}
    `;
    if (rxRows.length === 0) return fail("Prescription not found", 404);

    const shares = await sql`
      SELECT id, prescription_id, shared_email, shared_by_type, revoked_at, created_at
      FROM prescription_shares WHERE prescription_id = ${id} ORDER BY created_at DESC
    `;
    return NextResponse.json({ shares });
  } catch (err) {
    return handleApiError(err);
  }
}
