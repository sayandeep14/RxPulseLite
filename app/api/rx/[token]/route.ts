import { NextRequest, NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";
import { resolvePrescriptionByToken } from "@/lib/rx-share";

export const runtime = "nodejs";

// Public, token-gated: confirms a share link is real without revealing any prescription
// content — content only comes back after OTP verification via /view.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/rx/[token]">) {
  try {
    await ensureSchema();
    const { token } = await ctx.params;
    const record = await resolvePrescriptionByToken(token);
    if (!record) return fail("This prescription link is invalid.", 404);

    const hasPhone = !!record.patient_phone || (!!record.doctor_phone && record.doctor_phone_verified);
    const hasEmail = !!record.patient_email || (!!record.doctor_email && record.doctor_email_verified);

    return NextResponse.json({ ok: true, channels: { phone: hasPhone, email: hasEmail } });
  } catch (err) {
    return handleApiError(err);
  }
}
