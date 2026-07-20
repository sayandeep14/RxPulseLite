import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/referrals/[id]/respond">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id } = await ctx.params;
    const { action } = await req.json();
    if (action !== "accept" && action !== "decline") return fail("Invalid action");

    const rows = await sql`
      UPDATE consultation_referrals
      SET status = ${action === "accept" ? "accepted" : "declined"}, responded_at = now()
      WHERE id = ${id} AND referred_doctor_id = ${session.doctorId} AND status = 'pending'
      RETURNING *
    `;
    if (rows.length === 0) return fail("Referral not found", 404);
    return NextResponse.json({ referral: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
