import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { checkPhoneVerification } from "@/lib/sms";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { code } = await req.json();
    if (!code) return fail("Enter the code");

    const doctorRows = await sql`SELECT phone FROM doctors WHERE id = ${session.doctorId}`;
    const phone = doctorRows[0].phone;
    if (!phone) return fail("Add a phone number first.");

    const approved = await checkPhoneVerification(phone, String(code).trim());
    if (!approved) return fail("Incorrect or expired code.");

    await sql`UPDATE doctors SET phone_verified = true WHERE id = ${session.doctorId}`;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
