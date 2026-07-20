import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession, requireApprovedPatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { runConsultationTurn } from "@/lib/consultation-turn";
import type { AiProvider, ChatMessage, Patient } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/patient/appointments/[id]/messages">) {
  try {
    await ensureSchema();
    const session = await requireApprovedPatientSession();
    const { id: consultationId } = await ctx.params;
    const { answer } = await req.json();
    if (!answer) return fail("Answer required");

    const rows = await sql`
      SELECT * FROM consultations WHERE id = ${consultationId} AND patient_account_id = ${session.patientAccountId}
    `;
    if (rows.length === 0) return fail("Appointment not found", 404);
    const consultation = rows[0];
    if (consultation.status !== "in_progress" || consultation.appointment_status !== "pending") {
      return fail("This appointment's intake is complete — your doctor will take it from here.");
    }

    const patientRows = await sql`SELECT * FROM patients WHERE id = ${consultation.patient_id}`;
    const patient = patientRows[0] as Patient;

    const { ai, stored } = await runConsultationTurn({
      patient,
      priorMessages: (consultation.messages as ChatMessage[]).map((m) => ({ role: m.role, content: m.content })),
      newUserMessage: answer,
      provider: consultation.ai_provider as AiProvider,
      model: consultation.ai_model as string,
      doctorId: consultation.doctor_id,
    });

    const updated = await sql`
      UPDATE consultations SET messages = ${JSON.stringify(stored)}, status = ${
      ai.ready ? "ready_for_review" : "in_progress"
    }, updated_at = now()
      WHERE id = ${consultationId}
      RETURNING *
    `;
    return NextResponse.json({ consultation: updated[0], ai });
  } catch (err) {
    return handleApiError(err);
  }
}
