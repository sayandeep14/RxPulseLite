import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { hasConsultationAccess } from "@/lib/consultation-access";
import { createPrescriptionShare } from "@/lib/prescription-share";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/prescriptions/[id]/share">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    const { email } = await req.json();
    if (!email) return fail("Enter an email address to share with");

    const rows = await sql`
      SELECT pr.consultation_id, p.name AS patient_name FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      WHERE pr.id = ${id}
    `;
    if (rows.length === 0) return fail("Prescription not found", 404);
    const allowed = await hasConsultationAccess(rows[0].consultation_id, session.doctorId);
    if (!allowed) return fail("Prescription not found", 404);

    const doctorRows = await sql`SELECT name FROM doctors WHERE id = ${session.doctorId}`;

    const { token } = await createPrescriptionShare({
      prescriptionId: Number(id),
      email,
      sharedByType: "doctor",
      sharedByDoctorId: session.doctorId,
      sharedByName: doctorRows[0].name,
      patientName: rows[0].patient_name,
      origin: req.nextUrl.origin,
    });

    return NextResponse.json({ ok: true, token });
  } catch (err) {
    return handleApiError(err);
  }
}
