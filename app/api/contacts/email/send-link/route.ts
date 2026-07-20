import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { sendEmail } from "@/lib/email";
import {
  EMAIL_RESEND_COOLDOWN_SECONDS,
  EMAIL_TOKEN_EXPIRY_HOURS,
  generateEmailToken,
} from "@/lib/verification";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();

    const doctorRows = await sql`
      SELECT contact_email, contact_email_verified FROM doctors WHERE id = ${session.doctorId}
    `;
    const doctor = doctorRows[0];
    if (!doctor.contact_email) return fail("Add a contact email first, then send the verification link.");
    if (doctor.contact_email_verified) return fail("This email is already verified.");

    const recent = await sql`
      SELECT created_at FROM email_verifications
      WHERE doctor_id = ${session.doctorId} AND email = ${doctor.contact_email}
      ORDER BY created_at DESC LIMIT 1
    `;
    if (recent.length > 0) {
      const secondsSince = (Date.now() - new Date(recent[0].created_at).getTime()) / 1000;
      if (secondsSince < EMAIL_RESEND_COOLDOWN_SECONDS) {
        const wait = Math.ceil(EMAIL_RESEND_COOLDOWN_SECONDS - secondsSince);
        return fail(`Please wait ${wait}s before requesting another link.`);
      }
    }

    const token = generateEmailToken();
    const expiresAt = new Date(Date.now() + EMAIL_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

    await sql`
      INSERT INTO email_verifications (doctor_id, email, token, expires_at)
      VALUES (${session.doctorId}, ${doctor.contact_email}, ${token}, ${expiresAt.toISOString()})
    `;

    const verifyUrl = `${req.nextUrl.origin}/verify-email?token=${token}`;
    await sendEmail(
      doctor.contact_email,
      "Verify your RxPulse contact email",
      `<div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #0f766e;">Verify your email</h2>
        <p>Click the button below to verify this address for your RxPulse profile. This link expires in ${EMAIL_TOKEN_EXPIRY_HOURS} hours.</p>
        <p style="margin: 24px 0;">
          <a href="${verifyUrl}" style="background: #0f766e; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">Verify email</a>
        </p>
        <p style="color: #64748b; font-size: 13px;">If you didn't request this, you can safely ignore this email.</p>
      </div>`
    );

    return NextResponse.json({ ok: true, expiresInHours: EMAIL_TOKEN_EXPIRY_HOURS });
  } catch (err) {
    return handleApiError(err);
  }
}
