import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";
import { contactMatchesRecord, resolvePrescriptionByToken, type GuestChannel } from "@/lib/rx-share";
import { startPhoneVerification } from "@/lib/sms";
import { sendEmail } from "@/lib/email";
import {
  generateOtpCode,
  hashOtp,
  isValidEmailFormat,
  isValidPhoneFormat,
  OTP_EXPIRY_MINUTES,
  OTP_RESEND_COOLDOWN_SECONDS,
} from "@/lib/verification";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/rx/[token]/send-otp">) {
  try {
    await ensureSchema();
    const { token } = await ctx.params;
    const { channel, contact } = (await req.json()) as { channel: GuestChannel; contact: string };
    if (!channel || !contact) return fail("Enter a phone number or email.");

    const record = await resolvePrescriptionByToken(token);
    if (!record) return fail("This prescription link is invalid.", 404);

    const normalized = channel === "email" ? contact.toLowerCase().trim() : contact.trim();
    if (channel === "phone" && !isValidPhoneFormat(normalized)) return fail("Enter a valid phone number.");
    if (channel === "email" && !isValidEmailFormat(normalized)) return fail("Enter a valid email address.");

    if (!contactMatchesRecord(channel, normalized, record)) {
      return fail("We couldn't find a matching record for that phone number or email.");
    }

    if (channel === "phone") {
      await startPhoneVerification(normalized);
      return NextResponse.json({ ok: true, expiresInMinutes: 10 });
    }

    const recent = await sql`
      SELECT created_at FROM guest_email_otps
      WHERE prescription_id = ${record.prescription_id} AND email = ${normalized}
      ORDER BY created_at DESC LIMIT 1
    `;
    if (recent.length > 0) {
      const secondsSince = (Date.now() - new Date(recent[0].created_at).getTime()) / 1000;
      if (secondsSince < OTP_RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSince);
        return fail(`Please wait ${wait}s before requesting another code.`);
      }
    }

    const code = generateOtpCode();
    const codeHash = await hashOtp(code);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    await sql`
      INSERT INTO guest_email_otps (prescription_id, email, code_hash, expires_at)
      VALUES (${record.prescription_id}, ${normalized}, ${codeHash}, ${expiresAt.toISOString()})
    `;

    await sendEmail(
      normalized,
      "Your RxPulse verification code",
      `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #0f766e;">Verify to view your prescription</h2>
        <p>Your verification code is:</p>
        <p style="font-size: 32px; font-weight: 700; letter-spacing: 4px; color: #0f766e;">${code}</p>
        <p style="color: #64748b; font-size: 13px;">This code expires in ${OTP_EXPIRY_MINUTES} minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>`
    );

    return NextResponse.json({ ok: true, expiresInMinutes: OTP_EXPIRY_MINUTES });
  } catch (err) {
    return handleApiError(err);
  }
}
