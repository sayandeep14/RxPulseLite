import Anthropic from "@anthropic-ai/sdk";
import type { AiTurn, ChatMessage } from "@/lib/types";
import { CLINICAL_TOOL_DESCRIPTION, CLINICAL_TOOL_NAME, CLINICAL_TOOL_SCHEMA, SYSTEM_PROMPT } from "./schema";

export function isAnthropicConfigured(): boolean {
  return !!process.env.ANTHROPIC_API_KEY;
}

export async function callAnthropic(
  history: ChatMessage[],
  patientContext: string,
  model: string
): Promise<AiTurn> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const msg = await anthropic.messages.create({
    model,
    max_tokens: 1500,
    system: `${SYSTEM_PROMPT}\n\nPatient context:\n${patientContext}`,
    tools: [
      {
        name: CLINICAL_TOOL_NAME,
        description: CLINICAL_TOOL_DESCRIPTION,
        input_schema: CLINICAL_TOOL_SCHEMA as unknown as Anthropic.Tool.InputSchema,
      },
    ],
    tool_choice: { type: "tool", name: CLINICAL_TOOL_NAME },
    messages: history.map((m) => ({ role: m.role, content: m.content })),
  });

  const toolUse = msg.content.find((b) => b.type === "tool_use") as
    | { type: "tool_use"; input: unknown }
    | undefined;
  if (!toolUse) throw new Error("Anthropic did not return a structured response");
  return toolUse.input as AiTurn;
}

export async function callAnthropicSimpleChat(
  history: ChatMessage[],
  systemPrompt: string,
  model: string
): Promise<string> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const msg = await anthropic.messages.create({
    model,
    max_tokens: 500,
    system: systemPrompt,
    messages: history.map((m) => ({ role: m.role, content: m.content })),
  });
  const block = msg.content.find((b) => b.type === "text") as { type: "text"; text: string } | undefined;
  return block?.text ?? "Sorry, I couldn't come up with a response — please try again.";
}
