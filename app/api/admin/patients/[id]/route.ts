import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, PATIENT_ACCOUNT_SAFE_FIELDS } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { diffFields, notifyAccountUpdate } from "@/lib/admin-notify";
import { computeAge } from "@/lib/date";

export const runtime = "nodejs";

const FIELD_LABELS = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  gender: "Gender",
  date_of_birth: "Date of birth",
  blood_group: "Blood group",
  country: "Country",
  city: "City",
};

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/patients/[id]">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { id } = await ctx.params;
    const {
      name,
      email,
      phone,
      gender,
      dateOfBirth,
      bloodGroup,
      country,
      city,
      latitude,
      longitude,
      is_active,
      is_approved,
      notify,
    } = await req.json();

    const before = await sql`SELECT * FROM patient_accounts WHERE id = ${id}`;
    if (before.length === 0) return fail("Patient not found", 404);

    const age = dateOfBirth ? computeAge(dateOfBirth) : null;
    const rows = await sql`
      UPDATE patient_accounts SET
        name = COALESCE(${name || null}, name),
        email = COALESCE(${email || null}, email),
        phone = CASE WHEN ${phone !== undefined} THEN ${phone || null} ELSE phone END,
        gender = CASE WHEN ${gender !== undefined} THEN ${gender || null} ELSE gender END,
        date_of_birth = CASE WHEN ${dateOfBirth !== undefined} THEN ${dateOfBirth || null} ELSE date_of_birth END,
        age = COALESCE(${age}, age),
        blood_group = CASE WHEN ${bloodGroup !== undefined} THEN ${bloodGroup || null} ELSE blood_group END,
        country = CASE WHEN ${country !== undefined} THEN ${country || null} ELSE country END,
        city = CASE WHEN ${city !== undefined} THEN ${city || null} ELSE city END,
        latitude = CASE WHEN ${latitude !== undefined} THEN ${latitude} ELSE latitude END,
        longitude = CASE WHEN ${longitude !== undefined} THEN ${longitude} ELSE longitude END,
        is_active = COALESCE(${is_active ?? null}, is_active),
        is_approved = COALESCE(${is_approved ?? null}, is_approved)
      WHERE id = ${id}
      RETURNING ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)}
    `;
    const patient = rows[0];

    if (notify) {
      const changes = diffFields(
        before[0],
        { name, email, phone, gender, date_of_birth: dateOfBirth, blood_group: bloodGroup, country, city },
        FIELD_LABELS
      );
      try {
        await notifyAccountUpdate({ email: patient.email, name: patient.name, changes });
      } catch (err) {
        console.error("Failed to send patient update notification email:", err);
      }
    }

    return NextResponse.json({ patient });
  } catch (err) {
    return handleApiError(err);
  }
}

// Permanently deletes the patient account. Their doctor-owned patient records
// (patients.patient_account_id) are unlinked (ON DELETE SET NULL), not deleted — a doctor's
// clinical history of past visits stays intact even if the patient's own account is removed.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/patients/[id]">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { id } = await ctx.params;
    const rows = await sql`DELETE FROM patient_accounts WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) return fail("Patient not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
