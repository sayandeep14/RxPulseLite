import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { startPhoneVerification } from "@/lib/sms";

export const runtime = "nodejs";

export async function POST() {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();

    const doctorRows = await sql`SELECT phone, phone_verified FROM doctors WHERE id = ${session.doctorId}`;
    const doctor = doctorRows[0];
    if (!doctor.phone) return fail("Add a phone number first, then request a code.");
    if (doctor.phone_verified) return fail("This phone number is already verified.");

    await startPhoneVerification(doctor.phone);

    return NextResponse.json({ ok: true, expiresInMinutes: 10 });
  } catch (err) {
    return handleApiError(err);
  }
}
