import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";
import { contactMatchesRecord, resolvePrescriptionByToken, type GuestChannel } from "@/lib/rx-share";
import { checkPhoneVerification } from "@/lib/sms";
import { setGuestSessionCookie } from "@/lib/guest-session";
import { OTP_MAX_ATTEMPTS, verifyOtp } from "@/lib/verification";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/rx/[token]/verify-otp">) {
  try {
    await ensureSchema();
    const { token } = await ctx.params;
    const { channel, contact, code } = (await req.json()) as {
      channel: GuestChannel;
      contact: string;
      code: string;
    };
    if (!channel || !contact || !code) return fail("Enter the code.");

    const record = await resolvePrescriptionByToken(token);
    if (!record) return fail("This prescription link is invalid.", 404);

    const normalized = channel === "email" ? contact.toLowerCase().trim() : contact.trim();
    if (!contactMatchesRecord(channel, normalized, record)) {
      return fail("We couldn't find a matching record for that phone number or email.");
    }

    if (channel === "phone") {
      const approved = await checkPhoneVerification(normalized, String(code).trim());
      if (!approved) return fail("Incorrect or expired code.");
    } else {
      const rows = await sql`
        SELECT * FROM guest_email_otps
        WHERE prescription_id = ${record.prescription_id} AND email = ${normalized}
        ORDER BY created_at DESC LIMIT 1
      `;
      if (rows.length === 0) return fail("No code was requested. Please request a new one.");
      const otp = rows[0];
      if (new Date(otp.expires_at).getTime() < Date.now()) {
        return fail("That code has expired. Please request a new one.");
      }
      if (otp.attempts >= OTP_MAX_ATTEMPTS) {
        return fail("Too many incorrect attempts. Please request a new code.");
      }
      const matches = await verifyOtp(String(code).trim(), otp.code_hash);
      if (!matches) {
        await sql`UPDATE guest_email_otps SET attempts = attempts + 1 WHERE id = ${otp.id}`;
        return fail("Incorrect code.");
      }
      await sql`DELETE FROM guest_email_otps WHERE prescription_id = ${record.prescription_id} AND email = ${normalized}`;
    }

    await setGuestSessionCookie(record.prescription_id, token);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
