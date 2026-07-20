import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { fail, handleApiError } from "@/lib/api-utils";
import { getSharedGuestShareId } from "@/lib/shared-rx-session";
import { cleanChatForGuest, extractSymptomsSummary } from "@/lib/consultation-summary";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/rx/shared/[token]/view">) {
  try {
    await ensureSchema();
    const { token } = await ctx.params;

    const shareId = await getSharedGuestShareId(token);
    if (!shareId) return fail("Please verify your email to view this prescription.", 401);

    const shareRows = await sql`SELECT * FROM prescription_shares WHERE id = ${shareId} AND token = ${token}`;
    if (shareRows.length === 0 || shareRows[0].revoked_at) return fail("This share link is invalid or has been revoked.", 404);

    const rows = await sql`
      SELECT pr.*, p.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender,
        d.name AS doctor_name, d.specialty AS doctor_specialty, c.messages AS consultation_messages
      FROM prescriptions pr
      JOIN patients p ON p.id = pr.patient_id
      JOIN doctors d ON d.id = pr.doctor_id
      JOIN consultations c ON c.id = pr.consultation_id
      WHERE pr.id = ${shareRows[0].prescription_id}
    `;
    if (rows.length === 0) return fail("This prescription is no longer available.", 404);

    const { consultation_messages, ...prescription } = rows[0];
    const messages = consultation_messages as ChatMessage[];

    return NextResponse.json({
      prescription: { ...prescription, symptoms: extractSymptomsSummary(messages) },
      chat: cleanChatForGuest(messages),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
