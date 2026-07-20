import crypto from "crypto";
import { sql } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { isValidEmailFormat } from "@/lib/verification";

export type ShareRecord = {
  id: number;
  prescription_id: number;
  shared_email: string;
  shared_by_type: "doctor" | "patient";
  revoked_at: string | null;
};

export async function createPrescriptionShare(params: {
  prescriptionId: number;
  email: string;
  sharedByType: "doctor" | "patient";
  sharedByDoctorId?: number | null;
  sharedByPatientAccountId?: number | null;
  sharedByName: string;
  patientName: string;
  origin: string;
}): Promise<{ token: string }> {
  const normalized = params.email.toLowerCase().trim();
  if (!isValidEmailFormat(normalized)) throw new Error("Enter a valid email address");

  const token = crypto.randomBytes(18).toString("base64url");
  await sql`
    INSERT INTO prescription_shares (
      prescription_id, shared_email, shared_by_type, shared_by_doctor_id, shared_by_patient_account_id, token
    )
    VALUES (
      ${params.prescriptionId}, ${normalized}, ${params.sharedByType},
      ${params.sharedByDoctorId ?? null}, ${params.sharedByPatientAccountId ?? null}, ${token}
    )
  `;

  const link = `${params.origin}/rx/shared/${token}`;
  try {
    await sendEmail(
      normalized,
      `${params.sharedByName} shared a prescription with you on RxPulse`,
      `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #0f766e;">A prescription was shared with you</h2>
        <p><strong>${params.sharedByName}</strong> shared ${params.patientName}'s prescription with you on RxPulse.</p>
        <p><a href="${link}" style="color: #0f766e; font-weight: 600;">Open the prescription →</a></p>
        <p style="color: #64748b; font-size: 13px;">You'll need to verify this email address with a one-time code before viewing it. If you weren't expecting this, you can safely ignore this email.</p>
      </div>`
    );
  } catch (err) {
    // Don't leave a share record behind that claims to be active when the notification
    // never actually went out — the recipient would have no way to know it exists.
    await sql`DELETE FROM prescription_shares WHERE token = ${token}`;
    throw err;
  }

  return { token };
}

export async function resolvePrescriptionShareByToken(token: string): Promise<ShareRecord | null> {
  const rows = await sql`SELECT * FROM prescription_shares WHERE token = ${token}`;
  const record = rows[0] as ShareRecord | undefined;
  if (!record || record.revoked_at) return null;
  return record;
}
