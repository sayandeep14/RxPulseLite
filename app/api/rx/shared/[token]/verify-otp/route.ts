import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";
import { resolvePrescriptionShareByToken } from "@/lib/prescription-share";
import { setSharedGuestSessionCookie } from "@/lib/shared-rx-session";
import { OTP_MAX_ATTEMPTS, verifyOtp } from "@/lib/verification";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/rx/shared/[token]/verify-otp">) {
  try {
    await ensureSchema();
    const { token } = await ctx.params;
    const { email, code } = (await req.json()) as { email: string; code: string };
    if (!email || !code) return fail("Enter the code.");

    const record = await resolvePrescriptionShareByToken(token);
    if (!record) return fail("This share link is invalid or has been revoked.", 404);

    const normalized = email.toLowerCase().trim();
    if (normalized !== record.shared_email) {
      return fail("That email doesn't match who this was shared with.");
    }

    const rows = await sql`
      SELECT * FROM prescription_share_otps WHERE share_id = ${record.id} ORDER BY created_at DESC LIMIT 1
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
      await sql`UPDATE prescription_share_otps SET attempts = attempts + 1 WHERE id = ${otp.id}`;
      return fail("Incorrect code.");
    }
    await sql`DELETE FROM prescription_share_otps WHERE share_id = ${record.id}`;

    await setSharedGuestSessionCookie(record.id, token);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
