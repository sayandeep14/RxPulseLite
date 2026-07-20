import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Deliberately not session-gated: the token itself (emailed to the address) proves
// ownership, which is the standard pattern for email verification links.
export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    const token = req.nextUrl.searchParams.get("token");
    if (!token) return fail("Missing verification token");

    const rows = await sql`SELECT * FROM email_verifications WHERE token = ${token}`;
    if (rows.length === 0) return fail("This verification link is invalid.");
    const record = rows[0];

    if (record.used_at) return fail("This verification link has already been used.");
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return fail("This verification link has expired. Please request a new one.");
    }

    const doctorRows = await sql`SELECT contact_email FROM doctors WHERE id = ${record.doctor_id}`;
    if (doctorRows.length === 0 || doctorRows[0].contact_email !== record.email) {
      return fail("This email is no longer associated with the account. Please request a new link.");
    }

    await sql`UPDATE doctors SET contact_email_verified = true WHERE id = ${record.doctor_id}`;
    await sql`UPDATE email_verifications SET used_at = now() WHERE id = ${record.id}`;

    return NextResponse.json({ ok: true, email: record.email });
  } catch (err) {
    return handleApiError(err);
  }
}
