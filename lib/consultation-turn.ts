import { sql } from "@/lib/db";
import { buildPatientContext, callClinicalAI } from "@/lib/ai";
import { retrieveRelevantHistory } from "@/lib/knowledge-base";
import type { AiProvider, AiTurn, ChatMessage } from "@/lib/types";

type PatientLike = {
  id: number;
  name: string;
  age: number | null;
  date_of_birth?: string | null;
  gender: string | null;
  notes: string | null;
  blood_group?: string | null;
  allergies?: string[] | null;
  current_medications?: string[] | null;
  country?: string | null;
  city?: string | null;
  patient_account_id?: number | null;
};

// Shared by every place that advances an AI clinical conversation by one turn — the
// doctor-initiated flow, the patient-initiated appointment flow, and (implicitly) the
// Modify/Check paths, which are just another turn through this same function.
export async function runConsultationTurn(params: {
  patient: PatientLike;
  priorMessages: ChatMessage[];
  newUserMessage: string;
  provider: AiProvider;
  model: string;
  doctorId?: number;
  // Set when a doctor other than the consultation's own patient-facing "user" role is typing
  // this turn (i.e. any doctor, once the case has more than one with access) — attributes the
  // stored message so the chat log stays legible across multiple doctors.
  authorLabel?: string;
}): Promise<{ ai: AiTurn; stored: ChatMessage[] }> {
  const pastPrescriptions = await sql`
    SELECT diagnosis, created_at FROM prescriptions
    WHERE patient_id = ${params.patient.id} ORDER BY created_at DESC LIMIT 5
  `;
  const relevantHistory = await retrieveRelevantHistory({
    patientAccountId: params.patient.patient_account_id ?? null,
    patientId: params.patient.id,
    query: params.newUserMessage,
  });
  let doctorLocation: { country: string | null; city: string | null } | null = null;
  if (params.doctorId) {
    const doctorRows = await sql`SELECT country, city FROM doctors WHERE id = ${params.doctorId}`;
    doctorLocation = (doctorRows[0] as { country: string | null; city: string | null }) ?? null;
  }
  const patientContext = buildPatientContext(
    params.patient,
    pastPrescriptions as { diagnosis: string; created_at: string }[],
    relevantHistory,
    doctorLocation
  );
  const newMessage: ChatMessage = { role: "user", content: params.newUserMessage };
  if (params.authorLabel) newMessage.author = params.authorLabel;
  const messages: ChatMessage[] = params.priorMessages.concat([newMessage]);
  const ai = await callClinicalAI(params.provider, messages, patientContext, params.model);
  const stored = messages.concat([{ role: "assistant", content: JSON.stringify(ai) }]);
  return { ai, stored };
}
