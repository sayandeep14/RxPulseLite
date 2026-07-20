import { sql } from "@/lib/db";

// A doctor has access to a consultation if they're the original (primary) doctor, or an
// accepted referral brought them in. Used everywhere a doctor-side consultation/prescription
// route currently gates purely on `doctor_id = session.doctorId`.
export async function hasConsultationAccess(consultationId: number | string, doctorId: number): Promise<boolean> {
  const rows = await sql`
    SELECT 1 FROM consultations WHERE id = ${consultationId} AND doctor_id = ${doctorId}
    UNION ALL
    SELECT 1 FROM consultation_referrals
    WHERE consultation_id = ${consultationId} AND referred_doctor_id = ${doctorId} AND status = 'accepted'
    LIMIT 1
  `;
  return rows.length > 0;
}

export async function getViewerRole(
  consultationId: number | string,
  consultationDoctorId: number,
  viewerDoctorId: number
): Promise<"primary" | "referred" | null> {
  if (consultationDoctorId === viewerDoctorId) return "primary";
  const rows = await sql`
    SELECT 1 FROM consultation_referrals
    WHERE consultation_id = ${consultationId} AND referred_doctor_id = ${viewerDoctorId} AND status = 'accepted'
    LIMIT 1
  `;
  return rows.length > 0 ? "referred" : null;
}

// All doctors with access to a consultation right now — the primary doctor plus every
// accepted referral. Used for the "care team" display on the resulting prescription.
export async function getConsultationDoctorIds(consultationId: number | string, primaryDoctorId: number): Promise<number[]> {
  const referred = await sql`
    SELECT referred_doctor_id FROM consultation_referrals
    WHERE consultation_id = ${consultationId} AND status = 'accepted'
  `;
  return [primaryDoctorId, ...referred.map((r) => r.referred_doctor_id as number)];
}
