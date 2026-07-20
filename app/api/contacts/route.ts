import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { isValidEmailFormat, isValidPhoneFormat } from "@/lib/verification";

export const runtime = "nodejs";

const CONTACT_FIELDS = "phone, phone_verified, contact_email, contact_email_verified, clinic_address";

export async function GET() {
  try {
    await ensureSchema();
    const session = await requireSession();
    const rows = await sql`SELECT ${sql.unsafe(CONTACT_FIELDS)} FROM doctors WHERE id = ${session.doctorId}`;
    if (rows.length === 0) return fail("Not found", 404);
    return NextResponse.json({ contacts: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { phone, contact_email, clinic_address } = await req.json();

    const current = await sql`
      SELECT phone, contact_email FROM doctors WHERE id = ${session.doctorId}
    `;
    const existing = current[0];

    let normalizedPhone: string | null | undefined = undefined;
    if (phone !== undefined) {
      const trimmed = String(phone || "").trim();
      if (trimmed && !isValidPhoneFormat(trimmed)) return fail("Enter a valid phone number, e.g. +14155551234");
      normalizedPhone = trimmed || null;
    }

    let normalizedEmail: string | null | undefined = undefined;
    if (contact_email !== undefined) {
      const trimmed = String(contact_email || "")
        .trim()
        .toLowerCase();
      if (trimmed && !isValidEmailFormat(trimmed)) return fail("Enter a valid email address");
      normalizedEmail = trimmed || null;
    }

    const phoneChanged = normalizedPhone !== undefined && normalizedPhone !== existing.phone;
    const emailChanged = normalizedEmail !== undefined && normalizedEmail !== existing.contact_email;

    const rows = await sql`
      UPDATE doctors SET
        phone = CASE WHEN ${normalizedPhone !== undefined} THEN ${normalizedPhone ?? null} ELSE phone END,
        phone_verified = CASE WHEN ${phoneChanged} THEN false ELSE phone_verified END,
        contact_email = CASE WHEN ${normalizedEmail !== undefined} THEN ${normalizedEmail ?? null} ELSE contact_email END,
        contact_email_verified = CASE WHEN ${emailChanged} THEN false ELSE contact_email_verified END,
        clinic_address = CASE WHEN ${clinic_address !== undefined} THEN ${clinic_address || null} ELSE clinic_address END
      WHERE id = ${session.doctorId}
      RETURNING ${sql.unsafe(CONTACT_FIELDS)}
    `;
    return NextResponse.json({ contacts: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
