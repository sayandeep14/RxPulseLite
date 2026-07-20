import type { AiTurn, ChatMessage, GuestChatTurn, SymptomsSummary } from "@/lib/types";

// Derives a doctor-facing "what was reported" summary directly from the consultation
// transcript, rather than storing a separate snapshot at sign time.
export function extractSymptomsSummary(messages: ChatMessage[]): SymptomsSummary {
  const [first, ...rest] = messages;
  const presenting_complaint = (first?.content ?? "").replace(/^Presenting complaint: /, "");
  const reported_details = rest.filter((m) => m.role === "user").map((m) => m.content);
  return { presenting_complaint, reported_details };
}

// Strips the AI's internal clinical-reasoning asides ("thinking_note") and the final
// structured assessment — guests see only the back-and-forth, not the doctor's-eyes-only
// reasoning or the raw suggestion payload (the finalized prescription covers that).
export function cleanChatForGuest(messages: ChatMessage[]): GuestChatTurn[] {
  const turns: GuestChatTurn[] = [];
  for (const m of messages) {
    if (m.role === "user") {
      turns.push({ role: "user", content: m.content.replace(/^Presenting complaint: /, "") });
      continue;
    }
    try {
      const parsed = JSON.parse(m.content) as AiTurn;
      if (!parsed.ready && parsed.question) {
        turns.push({ role: "assistant", question: parsed.question });
      }
    } catch {
      /* ignore malformed entries */
    }
  }
  return turns;
}
