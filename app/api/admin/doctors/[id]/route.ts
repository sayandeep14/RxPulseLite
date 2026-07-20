import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, DOCTOR_SAFE_FIELDS } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { diffFields, notifyAccountUpdate } from "@/lib/admin-notify";

export const runtime = "nodejs";

const FIELD_LABELS = {
  name: "Name",
  specialty: "Specialty",
  designation: "Designation",
  license_number: "Registration/license number",
  email: "Email",
  phone: "Phone",
  country: "Country",
  city: "City",
  timezone: "Time zone",
  clinic_address: "Clinic address",
};

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/doctors/[id]">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { id } = await ctx.params;
    const {
      name,
      specialty,
      designation,
      license_number,
      email,
      phone,
      country,
      city,
      latitude,
      longitude,
      timezone,
      clinic_address,
      is_active,
      is_approved,
      notify,
    } = await req.json();

    const before = await sql`SELECT * FROM doctors WHERE id = ${id}`;
    if (before.length === 0) return fail("Doctor not found", 404);

    const rows = await sql`
      UPDATE doctors SET
        name = COALESCE(${name || null}, name),
        specialty = COALESCE(${specialty || null}, specialty),
        designation = CASE WHEN ${designation !== undefined} THEN ${designation || null} ELSE designation END,
        license_number = CASE WHEN ${license_number !== undefined} THEN ${license_number || null} ELSE license_number END,
        email = COALESCE(${email || null}, email),
        phone = CASE WHEN ${phone !== undefined} THEN ${phone || null} ELSE phone END,
        country = CASE WHEN ${country !== undefined} THEN ${country || null} ELSE country END,
        city = CASE WHEN ${city !== undefined} THEN ${city || null} ELSE city END,
        latitude = CASE WHEN ${latitude !== undefined} THEN ${latitude} ELSE latitude END,
        longitude = CASE WHEN ${longitude !== undefined} THEN ${longitude} ELSE longitude END,
        timezone = CASE WHEN ${timezone !== undefined} THEN ${timezone || null} ELSE timezone END,
        clinic_address = CASE WHEN ${clinic_address !== undefined} THEN ${clinic_address || null} ELSE clinic_address END,
        is_active = COALESCE(${is_active ?? null}, is_active),
        is_approved = COALESCE(${is_approved ?? null}, is_approved)
      WHERE id = ${id}
      RETURNING ${sql.unsafe(DOCTOR_SAFE_FIELDS)}
    `;
    const doctor = rows[0];

    if (notify) {
      const changes = diffFields(
        before[0],
        { name, specialty, designation, license_number, email, phone, country, city, timezone, clinic_address },
        FIELD_LABELS
      );
      try {
        await notifyAccountUpdate({ email: doctor.email, name: doctor.name, changes });
      } catch (err) {
        console.error("Failed to send doctor update notification email:", err);
      }
    }

    return NextResponse.json({ doctor });
  } catch (err) {
    return handleApiError(err);
  }
}

// Permanently deletes the doctor and, per ON DELETE CASCADE, every patient record,
// consultation, and prescription tied to them. Irreversible — the admin UI requires typing
// the doctor's name to confirm before calling this.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/doctors/[id]">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { id } = await ctx.params;
    const rows = await sql`DELETE FROM doctors WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) return fail("Doctor not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
