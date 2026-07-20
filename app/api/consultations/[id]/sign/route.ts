import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { addKnowledgeBaseEntry } from "@/lib/knowledge-base";
import { hasConsultationAccess } from "@/lib/consultation-access";
import type { Medicine } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/consultations/[id]/sign">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id: consultationId } = await ctx.params;
    const { pin, esignName, diagnosis, medicines, tests, advice, cosignNote } = await req.json();
    if (!pin || !esignName) return fail("Missing e-sign fields");

    const doctorRows = await sql`SELECT * FROM doctors WHERE id = ${session.doctorId}`;
    const doctor = doctorRows[0];
    const pinOk = await bcrypt.compare(String(pin), doctor.pin_hash);
    if (!pinOk) return fail("Incorrect PIN", 401);

    const allowed = await hasConsultationAccess(consultationId, session.doctorId);
    if (!allowed) return fail("Consultation not found", 404);
    const consultRows = await sql`SELECT * FROM consultations WHERE id = ${consultationId}`;
    const consultation = consultRows[0];

    // If this consultation already has a signed prescription, any other doctor with case
    // access (i.e. a referred doctor accepted onto it) co-signs the existing record instead
    // of creating a competing one — one authoritative prescription, an audit trail of every
    // doctor who signed off on it.
    const existingRx = await sql`SELECT * FROM prescriptions WHERE consultation_id = ${consultationId}`;
    if (existingRx.length > 0) {
      if (existingRx[0].doctor_id === session.doctorId) {
        return fail("You've already signed this prescription.");
      }
      await sql`
        INSERT INTO prescription_cosigns (prescription_id, doctor_id, esign_name, note)
        VALUES (${existingRx[0].id}, ${session.doctorId}, ${esignName}, ${cosignNote || null})
      `;
      const joined = await sql`
        SELECT pr.*, p.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender,
          p.phone AS patient_phone, p.email AS patient_email, p.patient_account_id AS patient_account_id,
          d.name AS doctor_name, d.specialty AS doctor_specialty
        FROM prescriptions pr
        JOIN patients p ON p.id = pr.patient_id
        JOIN doctors d ON d.id = pr.doctor_id
        WHERE pr.id = ${existingRx[0].id}
      `;
      return NextResponse.json({ prescription: joined[0] });
    }

    if (!diagnosis) return fail("Missing e-sign fields");

    const shareToken = crypto.randomBytes(18).toString("base64url");
    const rxRows = await sql`
      INSERT INTO prescriptions (consultation_id, patient_id, doctor_id, diagnosis, medicines, tests, advice, esign_name, share_token)
      VALUES (${consultationId}, ${consultation.patient_id}, ${session.doctorId}, ${diagnosis},
        ${JSON.stringify(medicines || [])}, ${JSON.stringify(tests || [])}, ${advice || null}, ${esignName}, ${shareToken})
      RETURNING *
    `;
    await sql`UPDATE consultations SET status = 'completed', updated_at = now() WHERE id = ${consultationId}`;

    const joined = await sql`
      SELECT pr.*, p.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender, p.phone AS patient_phone, p.email AS patient_email,
        p.patient_account_id AS patient_account_id,
        d.name AS doctor_name, d.specialty AS doctor_specialty
      FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      JOIN doctors d ON d.id = pr.doctor_id
      WHERE pr.id = ${rxRows[0].id}
    `;

    // Build a knowledge base entry from this signed encounter so future consultations for
    // this patient (with any doctor, since scope is unified) can retrieve it. Never on a raw
    // unreviewed AI assessment — only once a doctor has actually signed. Awaited (rather than
    // fire-and-forget) since a serverless function may be frozen right after the response is
    // sent; the write itself never throws (failures are caught and logged internally).
    const rx = joined[0];
    const medicineList = ((medicines || []) as Medicine[])
      .map((m) => `${m.name} ${m.dosage} ${m.frequency} for ${m.duration}`)
      .join("; ");
    const summary = `Chief complaint/diagnosis: ${diagnosis}. ${
      medicineList ? `Prescribed: ${medicineList}. ` : ""
    }${tests?.length ? `Tests ordered: ${tests.join(", ")}. ` : ""}${advice ? `Advice: ${advice}.` : ""}`;
    await addKnowledgeBaseEntry({
      patientAccountId: rx.patient_account_id ?? null,
      patientId: consultation.patient_id,
      doctorId: session.doctorId,
      consultationId: Number(consultationId),
      summary,
    });

    return NextResponse.json({ prescription: rx });
  } catch (err) {
    return handleApiError(err);
  }
}
