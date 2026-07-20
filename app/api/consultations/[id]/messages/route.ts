import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { runConsultationTurn } from "@/lib/consultation-turn";
import { DEFAULT_MODEL } from "@/lib/ai-models";
import { getViewerRole, hasConsultationAccess } from "@/lib/consultation-access";
import type { AiProvider, ChatMessage, Patient } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/consultations/[id]/messages">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id: consultationId } = await ctx.params;
    const { answer } = await req.json();
    if (!answer) return fail("Answer required");

    const rows = await sql`SELECT * FROM consultations WHERE id = ${consultationId}`;
    if (rows.length === 0) return fail("Consultation not found", 404);
    const consultation = rows[0];
    const allowed = await hasConsultationAccess(consultationId, session.doctorId);
    if (!allowed) return fail("Consultation not found", 404);

    const patientRows = await sql`SELECT * FROM patients WHERE id = ${consultation.patient_id}`;
    const patient = patientRows[0] as Patient;

    // Only attribute messages once a case has more than one doctor with access — keeps the
    // common single-doctor case's chat log exactly as it always looked.
    let authorLabel: string | undefined;
    const otherDoctorsCount = await sql`
      SELECT count(*)::int AS n FROM consultation_referrals
      WHERE consultation_id = ${consultationId} AND status = 'accepted'
    `;
    if (otherDoctorsCount[0].n > 0) {
      const viewerRole = await getViewerRole(consultationId, consultation.doctor_id, session.doctorId);
      const doctorRows = await sql`SELECT name FROM doctors WHERE id = ${session.doctorId}`;
      authorLabel = `${doctorRows[0].name}${viewerRole === "referred" ? " (referred)" : ""}`;
    }

    // A consultation is created with a pinned provider/model so it stays consistent
    // throughout, even if the doctor changes their default later. Older consultations
    // created before this existed fall back to the doctor's current preference.
    let provider: AiProvider = consultation.ai_provider;
    let model: string = consultation.ai_model;
    if (!provider || !model) {
      const doctorRows = await sql`
        SELECT preferred_provider, preferred_model FROM doctors WHERE id = ${session.doctorId}
      `;
      provider = provider ?? (doctorRows[0].preferred_provider as AiProvider);
      model = model ?? doctorRows[0].preferred_model ?? DEFAULT_MODEL[provider];
    }

    const priorMessages = (consultation.messages as ChatMessage[]).map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const { ai, stored } = await runConsultationTurn({
      patient,
      priorMessages,
      newUserMessage: answer,
      provider,
      model,
      doctorId: session.doctorId,
      authorLabel,
    });

    const updated = await sql`
      UPDATE consultations SET messages = ${JSON.stringify(stored)}, status = ${
      ai.ready ? "ready_for_review" : "in_progress"
    }, ai_provider = ${provider}, ai_model = ${model}, updated_at = now()
      WHERE id = ${consultationId}
      RETURNING *
    `;
    return NextResponse.json({ consultation: updated[0], ai });
  } catch (err) {
    return handleApiError(err);
  }
}
