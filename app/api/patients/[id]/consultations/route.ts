import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { runConsultationTurn } from "@/lib/consultation-turn";
import { DEFAULT_MODEL, isValidModel } from "@/lib/ai-models";
import type { AiProvider, Patient } from "@/lib/types";

export const runtime = "nodejs";

const VALID_PROVIDERS: AiProvider[] = ["anthropic", "openai", "gemini"];

export async function POST(req: NextRequest, ctx: RouteContext<"/api/patients/[id]/consultations">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id: patientId } = await ctx.params;
    const { initialComplaint, provider: requestedProvider, model: requestedModel } = await req.json();
    if (!initialComplaint) return fail("Please describe the presenting complaint");

    const patientRows = await sql`
      SELECT * FROM patients WHERE id = ${patientId} AND doctor_id = ${session.doctorId}
    `;
    if (patientRows.length === 0) return fail("Patient not found", 404);
    const patient = patientRows[0] as Patient;

    const doctorRows = await sql`
      SELECT preferred_provider, preferred_model FROM doctors WHERE id = ${session.doctorId}
    `;
    const doctor = doctorRows[0];

    const provider: AiProvider =
      requestedProvider && VALID_PROVIDERS.includes(requestedProvider)
        ? requestedProvider
        : (doctor.preferred_provider as AiProvider);
    const model: string =
      requestedModel && isValidModel(provider, requestedModel)
        ? requestedModel
        : provider === doctor.preferred_provider
        ? doctor.preferred_model
        : DEFAULT_MODEL[provider];

    const { ai, stored } = await runConsultationTurn({
      patient,
      priorMessages: [],
      newUserMessage: `Presenting complaint: ${initialComplaint}`,
      provider,
      model,
      doctorId: session.doctorId,
    });

    const rows = await sql`
      INSERT INTO consultations (patient_id, doctor_id, messages, status, ai_provider, ai_model)
      VALUES (${patientId}, ${session.doctorId}, ${JSON.stringify(stored)}, ${
      ai.ready ? "ready_for_review" : "in_progress"
    }, ${provider}, ${model})
      RETURNING *
    `;
    return NextResponse.json({ consultation: rows[0], ai });
  } catch (err) {
    return handleApiError(err);
  }
}
