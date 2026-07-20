import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";
import { resolvePrescriptionShareByToken } from "@/lib/prescription-share";
import { sendEmail } from "@/lib/email";
import {
  generateOtpCode,
  hashOtp,
  isValidEmailFormat,
  OTP_EXPIRY_MINUTES,
  OTP_RESEND_COOLDOWN_SECONDS,
} from "@/lib/verification";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/rx/shared/[token]/send-otp">) {
  try {
    await ensureSchema();
    const { token } = await ctx.params;
    const { email } = (await req.json()) as { email: string };
    if (!email) return fail("Enter the email this was shared with.");

    const record = await resolvePrescriptionShareByToken(token);
    if (!record) return fail("This share link is invalid or has been revoked.", 404);

    const normalized = email.toLowerCase().trim();
    if (!isValidEmailFormat(normalized)) return fail("Enter a valid email address.");
    if (normalized !== record.shared_email) {
      return fail("That email doesn't match who this was shared with.");
    }

    const recent = await sql`
      SELECT created_at FROM prescription_share_otps WHERE share_id = ${record.id} ORDER BY created_at DESC LIMIT 1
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
      INSERT INTO prescription_share_otps (share_id, code_hash, expires_at)
      VALUES (${record.id}, ${codeHash}, ${expiresAt.toISOString()})
    `;

    await sendEmail(
      normalized,
      "Your RxPulse verification code",
      `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #0f766e;">Verify to view this shared prescription</h2>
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
