import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requirePatientSession, requireApprovedPatientSession } from "@/lib/patient-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { callRemedyChat } from "@/lib/ai";
import type { ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

async function getOrCreateChat(patientAccountId: number) {
  const rows = await sql`SELECT * FROM home_remedy_chats WHERE patient_account_id = ${patientAccountId}`;
  if (rows.length > 0) return rows[0];
  const created = await sql`
    INSERT INTO home_remedy_chats (patient_account_id, messages) VALUES (${patientAccountId}, '[]') RETURNING *
  `;
  return created[0];
}

export async function GET() {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const chat = await getOrCreateChat(session.patientAccountId);
    return NextResponse.json({ chat });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedPatientSession();
    const { message } = await req.json();
    if (!message) return fail("Message required");

    const chat = await getOrCreateChat(session.patientAccountId);
    const priorMessages = (chat.messages as ChatMessage[]) ?? [];
    const messages: ChatMessage[] = priorMessages.concat([{ role: "user", content: message }]);

    const reply = await callRemedyChat(messages);
    const stored = messages.concat([{ role: "assistant", content: reply }]);

    const updated = await sql`
      UPDATE home_remedy_chats SET messages = ${JSON.stringify(stored)}, updated_at = now()
      WHERE id = ${chat.id}
      RETURNING *
    `;
    return NextResponse.json({ chat: updated[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
