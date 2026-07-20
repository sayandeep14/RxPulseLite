import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { extractSymptomsSummary } from "@/lib/consultation-summary";
import { hasConsultationAccess } from "@/lib/consultation-access";
import type { CareTeamMember, ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/prescriptions/[id]">) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const { id } = await ctx.params;
    const rows = await sql`
      SELECT pr.*, p.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender, p.phone AS patient_phone, p.email AS patient_email,
        d.name AS doctor_name, d.specialty AS doctor_specialty, c.messages AS consultation_messages,
        c.id AS consultation_id_ref
      FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      JOIN doctors d ON d.id = pr.doctor_id
      JOIN consultations c ON c.id = pr.consultation_id
      WHERE pr.id = ${id}
    `;
    if (rows.length === 0) return fail("Prescription not found", 404);
    const { consultation_messages, consultation_id_ref, ...prescription } = rows[0];

    const allowed = await hasConsultationAccess(consultation_id_ref, session.doctorId);
    if (!allowed) return fail("Prescription not found", 404);

    const cosigns = await sql`
      SELECT pc.*, d.name AS doctor_name, d.specialty AS doctor_specialty
      FROM prescription_cosigns pc
      JOIN doctors d ON d.id = pc.doctor_id
      WHERE pc.prescription_id = ${id}
      ORDER BY pc.created_at ASC
    `;

    const referrals = await sql`
      SELECT r.referred_doctor_id, d.name, d.specialty
      FROM consultation_referrals r
      JOIN doctors d ON d.id = r.referred_doctor_id
      WHERE r.consultation_id = ${consultation_id_ref} AND r.status = 'accepted'
    `;
    const cosignerIds = new Set(cosigns.map((c) => c.doctor_id));
    const careTeam: CareTeamMember[] = [
      { doctor_id: prescription.doctor_id, name: prescription.doctor_name, specialty: prescription.doctor_specialty, role: "primary" },
      ...referrals
        .filter((r) => !cosignerIds.has(r.referred_doctor_id))
        .map((r) => ({ doctor_id: r.referred_doctor_id, name: r.name, specialty: r.specialty, role: "referred" as const })),
      ...cosigns.map((c) => ({ doctor_id: c.doctor_id, name: c.doctor_name, specialty: c.doctor_specialty, role: "cosigner" as const })),
    ];

    return NextResponse.json({
      prescription: {
        ...prescription,
        symptoms: extractSymptomsSummary(consultation_messages as ChatMessage[]),
        cosigns,
        care_team: careTeam,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
