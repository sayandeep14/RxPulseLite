import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession, requireApprovedPatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { runConsultationTurn } from "@/lib/consultation-turn";
import { DEFAULT_MODEL } from "@/lib/ai-models";
import type { AiProvider, Patient } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const appointments = await sql`
      SELECT c.*, p.name AS patient_name, d.name AS doctor_name, d.specialty AS doctor_specialty,
        pr.id AS prescription_id
      FROM consultations c
      JOIN patients p ON p.id = c.patient_id
      JOIN doctors d ON d.id = c.doctor_id
      LEFT JOIN prescriptions pr ON pr.consultation_id = c.id
      WHERE c.patient_account_id = ${session.patientAccountId} AND c.initiated_by = 'patient'
      ORDER BY c.created_at DESC
    `;
    return NextResponse.json({ appointments });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedPatientSession();
    const { doctorId, preferredTime, initialComplaint } = await req.json();
    if (!doctorId || !initialComplaint) return fail("Choose a doctor and describe your problem");

    const doctorRows = await sql`
      SELECT id, preferred_provider, preferred_model FROM doctors WHERE id = ${doctorId}
    `;
    if (doctorRows.length === 0) return fail("Doctor not found", 404);
    const doctor = doctorRows[0];

    const accountRows = await sql`SELECT * FROM patient_accounts WHERE id = ${session.patientAccountId}`;
    const account = accountRows[0];

    // Reuse an existing patient record under this doctor if one is already linked to this
    // account (e.g. a returning patient); otherwise create one from the account's profile.
    // Either way, always refresh the clinical profile fields from the account so the AI sees
    // the patient's latest self-reported allergies/medications/etc, not a stale snapshot.
    let patientRows = await sql`
      SELECT * FROM patients WHERE doctor_id = ${doctorId} AND patient_account_id = ${session.patientAccountId}
    `;
    if (patientRows.length === 0) {
      patientRows = await sql`
        INSERT INTO patients (
          doctor_id, name, age, gender, phone, email, patient_account_id,
          date_of_birth, blood_group, allergies, current_medications, country, city
        )
        VALUES (
          ${doctorId}, ${account.name}, ${account.age || null}, ${account.gender || null},
          ${account.phone || null}, ${account.email}, ${session.patientAccountId},
          ${account.date_of_birth || null}, ${account.blood_group || null},
          ${JSON.stringify(account.allergies || [])}, ${JSON.stringify(account.current_medications || [])},
          ${account.country || null}, ${account.city || null}
        )
        RETURNING *
      `;
    } else {
      patientRows = await sql`
        UPDATE patients SET
          age = ${account.age || null}, gender = ${account.gender || null},
          date_of_birth = ${account.date_of_birth || null}, blood_group = ${account.blood_group || null},
          allergies = ${JSON.stringify(account.allergies || [])},
          current_medications = ${JSON.stringify(account.current_medications || [])},
          country = ${account.country || null}, city = ${account.city || null}
        WHERE id = ${patientRows[0].id}
        RETURNING *
      `;
    }
    const patient = patientRows[0] as Patient;

    const provider = doctor.preferred_provider as AiProvider;
    const model: string = doctor.preferred_model || DEFAULT_MODEL[provider];

    const { ai, stored } = await runConsultationTurn({
      patient,
      priorMessages: [],
      newUserMessage: `Presenting complaint: ${initialComplaint}`,
      provider,
      model,
      doctorId,
    });

    const rows = await sql`
      INSERT INTO consultations (
        patient_id, doctor_id, messages, status, ai_provider, ai_model,
        initiated_by, appointment_status, preferred_time, patient_account_id
      )
      VALUES (
        ${patient.id}, ${doctorId}, ${JSON.stringify(stored)}, ${ai.ready ? "ready_for_review" : "in_progress"},
        ${provider}, ${model}, 'patient', 'pending', ${preferredTime || null}, ${session.patientAccountId}
      )
      RETURNING *
    `;
    return NextResponse.json({ consultation: rows[0], ai });
  } catch (err) {
    return handleApiError(err);
  }
}
