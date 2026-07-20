import OpenAI from "openai";
import type { AiTurn, ChatMessage } from "@/lib/types";
import { CLINICAL_TOOL_DESCRIPTION, CLINICAL_TOOL_NAME, CLINICAL_TOOL_SCHEMA, SYSTEM_PROMPT } from "./schema";

export function isOpenAiConfigured(): boolean {
  return !!process.env.OPENAI_API_KEY;
}

export async function callOpenAi(
  history: ChatMessage[],
  patientContext: string,
  model: string
): Promise<AiTurn> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const completion = await client.chat.completions.create({
    model,
    messages: [
      { role: "system", content: `${SYSTEM_PROMPT}\n\nPatient context:\n${patientContext}` },
      ...history.map((m) => ({ role: m.role, content: m.content })),
    ],
    tools: [
      {
        type: "function",
        function: {
          name: CLINICAL_TOOL_NAME,
          description: CLINICAL_TOOL_DESCRIPTION,
          parameters: CLINICAL_TOOL_SCHEMA,
        },
      },
    ],
    tool_choice: { type: "function", function: { name: CLINICAL_TOOL_NAME } },
  });

  const toolCall = completion.choices[0]?.message?.tool_calls?.[0];
  if (!toolCall || toolCall.type !== "function") {
    throw new Error("OpenAI did not return a structured response");
  }
  return JSON.parse(toolCall.function.arguments) as AiTurn;
}

export async function callOpenAiSimpleChat(
  history: ChatMessage[],
  systemPrompt: string,
  model: string
): Promise<string> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: "system", content: systemPrompt }, ...history.map((m) => ({ role: m.role, content: m.content }))],
  });
  return completion.choices[0]?.message?.content ?? "Sorry, I couldn't come up with a response — please try again.";
}
