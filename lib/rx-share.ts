import { sql } from "@/lib/db";

export type GuestChannel = "phone" | "email";

export type PrescriptionAuthRecord = {
  prescription_id: number;
  patient_id: number;
  doctor_id: number;
  patient_phone: string | null;
  patient_email: string | null;
  doctor_phone: string | null;
  doctor_phone_verified: boolean;
  doctor_email: string | null;
  doctor_email_verified: boolean;
};

export async function resolvePrescriptionByToken(token: string): Promise<PrescriptionAuthRecord | null> {
  const rows = await sql`
    SELECT pr.id AS prescription_id, pr.patient_id, pr.doctor_id,
      p.phone AS patient_phone, p.email AS patient_email,
      d.phone AS doctor_phone, d.phone_verified AS doctor_phone_verified,
      d.contact_email AS doctor_email, d.contact_email_verified AS doctor_email_verified
    FROM prescriptions pr
    JOIN patients p ON p.id = pr.patient_id
    JOIN doctors d ON d.id = pr.doctor_id
    WHERE pr.share_token = ${token}
  `;
  return (rows[0] as PrescriptionAuthRecord) ?? null;
}

// Whoever holds the patient's own phone/email, OR the doctor's own *verified* phone/email
// (e.g. for QA'ing what a patient sees), may unlock this prescription's guest view.
export function contactMatchesRecord(channel: GuestChannel, contact: string, record: PrescriptionAuthRecord): boolean {
  if (channel === "phone") {
    const normalized = contact.trim();
    return (
      (!!record.patient_phone && normalized === record.patient_phone) ||
      (!!record.doctor_phone && record.doctor_phone_verified && normalized === record.doctor_phone)
    );
  }
  const normalized = contact.toLowerCase().trim();
  return (
    (!!record.patient_email && normalized === record.patient_email) ||
    (!!record.doctor_email && record.doctor_email_verified && normalized === record.doctor_email)
  );
}
