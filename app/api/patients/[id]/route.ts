import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { isValidEmailFormat, isValidPhoneFormat } from "@/lib/verification";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/patients/[id]">) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const { id } = await ctx.params;
    // A referred doctor can open this patient too (via an accepted referral), but must only
    // see the specific consultation(s) they were referred into — not the patient's full
    // history with the owning doctor, which would be a privacy violation.
    const patientRows = await sql`
      SELECT * FROM patients WHERE id = ${id} AND (
        doctor_id = ${session.doctorId}
        OR id IN (
          SELECT c.patient_id FROM consultations c
          JOIN consultation_referrals r ON r.consultation_id = c.id
          WHERE r.referred_doctor_id = ${session.doctorId} AND r.status = 'accepted'
        )
      )
    `;
    if (patientRows.length === 0) return fail("Patient not found", 404);
    const isOwner = patientRows[0].doctor_id === session.doctorId;

    const consultations = isOwner
      ? await sql`SELECT * FROM consultations WHERE patient_id = ${id} ORDER BY created_at DESC`
      : await sql`
          SELECT c.* FROM consultations c
          JOIN consultation_referrals r ON r.consultation_id = c.id
          WHERE c.patient_id = ${id} AND r.referred_doctor_id = ${session.doctorId} AND r.status = 'accepted'
          ORDER BY c.created_at DESC
        `;

    const consultationIds = consultations.map((c) => c.id as number);
    const prescriptions = isOwner
      ? await sql`SELECT * FROM prescriptions WHERE patient_id = ${id} ORDER BY created_at DESC`
      : consultationIds.length > 0
      ? await sql`
          SELECT * FROM prescriptions WHERE patient_id = ${id} AND consultation_id = ANY(${consultationIds})
          ORDER BY created_at DESC
        `
      : [];
    return NextResponse.json({ patient: patientRows[0], consultations, prescriptions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/patients/[id]">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    const { name, age, gender, notes, phone, email } = await req.json();
    if (!name) return fail("Patient name required");
    if (phone && !isValidPhoneFormat(phone)) return fail("Enter a valid phone number, e.g. +14155551234");
    if (email && !isValidEmailFormat(email)) return fail("Enter a valid email address");
    const rows = await sql`
      UPDATE patients SET
        name = ${name},
        age = ${age || null},
        gender = ${gender || null},
        notes = ${notes || null},
        phone = ${phone || null},
        email = ${email ? String(email).toLowerCase().trim() : null}
      WHERE id = ${id} AND doctor_id = ${session.doctorId}
      RETURNING *
    `;
    if (rows.length === 0) return fail("Patient not found", 404);
    return NextResponse.json({ patient: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
