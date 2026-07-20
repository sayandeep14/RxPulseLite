import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { hasConsultationAccess } from "@/lib/consultation-access";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/consultations/[id]/refer">) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { id: consultationId } = await ctx.params;
    const { doctorId, note } = await req.json();
    if (!doctorId) return fail("Choose a doctor to refer this case to");
    if (Number(doctorId) === session.doctorId) return fail("You can't refer a case to yourself");

    const allowed = await hasConsultationAccess(consultationId, session.doctorId);
    if (!allowed) return fail("Consultation not found", 404);

    const targetRows = await sql`SELECT id FROM doctors WHERE id = ${doctorId}`;
    if (targetRows.length === 0) return fail("Doctor not found", 404);

    const existing = await sql`
      SELECT id, status FROM consultation_referrals
      WHERE consultation_id = ${consultationId} AND referred_doctor_id = ${doctorId}
      ORDER BY created_at DESC LIMIT 1
    `;
    if (existing.length > 0 && existing[0].status === "pending") {
      return fail("A referral to this doctor is already pending");
    }
    if (existing.length > 0 && existing[0].status === "accepted") {
      return fail("This doctor already has access to this case");
    }

    const rows = await sql`
      INSERT INTO consultation_referrals (consultation_id, referred_doctor_id, referred_by_doctor_id, note)
      VALUES (${consultationId}, ${doctorId}, ${session.doctorId}, ${note || null})
      RETURNING *
    `;
    return NextResponse.json({ referral: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
