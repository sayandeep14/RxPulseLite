import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession, requireApprovedPatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { createPrescriptionShare } from "@/lib/prescription-share";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/patient/prescriptions/[id]/share">) {
  try {
    await ensureSchema();
    const session = await requireApprovedPatientSession();
    const { id } = await ctx.params;
    const { email } = await req.json();
    if (!email) return fail("Enter an email address to share with");

    const rows = await sql`
      SELECT pr.id, p.name AS patient_name FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      WHERE pr.id = ${id} AND p.patient_account_id = ${session.patientAccountId}
    `;
    if (rows.length === 0) return fail("Prescription not found", 404);

    const { token } = await createPrescriptionShare({
      prescriptionId: Number(id),
      email,
      sharedByType: "patient",
      sharedByPatientAccountId: session.patientAccountId,
      sharedByName: session.name,
      patientName: rows[0].patient_name,
      origin: req.nextUrl.origin,
    });

    return NextResponse.json({ ok: true, token });
  } catch (err) {
    return handleApiError(err);
  }
}
