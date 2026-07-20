import { NextRequest, NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";
import { resolvePrescriptionShareByToken } from "@/lib/prescription-share";

export const runtime = "nodejs";

// Public, token-gated: confirms a share link is real without revealing any content.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/rx/shared/[token]">) {
  try {
    await ensureSchema();
    const { token } = await ctx.params;
    const record = await resolvePrescriptionShareByToken(token);
    if (!record) return fail("This share link is invalid or has been revoked.", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
