import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { extractSymptomsSummary } from "@/lib/consultation-summary";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/patient/prescriptions/[id]">) {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const { id } = await ctx.params;
    const rows = await sql`
      SELECT pr.*, p.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender,
        d.name AS doctor_name, d.specialty AS doctor_specialty, c.messages AS consultation_messages
      FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      JOIN doctors d ON d.id = pr.doctor_id
      JOIN consultations c ON c.id = pr.consultation_id
      WHERE pr.id = ${id} AND p.patient_account_id = ${session.patientAccountId}
    `;
    if (rows.length === 0) return fail("Prescription not found", 404);
    const { consultation_messages, ...prescription } = rows[0];
    return NextResponse.json({
      prescription: { ...prescription, symptoms: extractSymptomsSummary(consultation_messages as ChatMessage[]) },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
