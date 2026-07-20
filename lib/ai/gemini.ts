import { FunctionCallingMode, GoogleGenerativeAI } from "@google/generative-ai";
import type { AiTurn, ChatMessage } from "@/lib/types";
import { CLINICAL_TOOL_DESCRIPTION, CLINICAL_TOOL_NAME, CLINICAL_TOOL_SCHEMA, SYSTEM_PROMPT, toGeminiSchema } from "./schema";

export function isGeminiConfigured(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

export async function callGemini(
  history: ChatMessage[],
  patientContext: string,
  modelId: string
): Promise<AiTurn> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

  const generativeModel = genAI.getGenerativeModel({
    model: modelId,
    systemInstruction: `${SYSTEM_PROMPT}\n\nPatient context:\n${patientContext}`,
    tools: [
      {
        functionDeclarations: [
          {
            name: CLINICAL_TOOL_NAME,
            description: CLINICAL_TOOL_DESCRIPTION,
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            parameters: toGeminiSchema(CLINICAL_TOOL_SCHEMA) as any,
          },
        ],
      },
    ],
    toolConfig: {
      functionCallingConfig: {
        mode: FunctionCallingMode.ANY,
        allowedFunctionNames: [CLINICAL_TOOL_NAME],
      },
    },
  });

  const result = await generativeModel.generateContent({
    contents: history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  });

  const call = result.response.functionCalls()?.[0];
  if (!call) throw new Error("Gemini did not return a structured response");
  return call.args as AiTurn;
}

export async function callGeminiSimpleChat(
  history: ChatMessage[],
  systemPrompt: string,
  modelId: string
): Promise<string> {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");
  const generativeModel = genAI.getGenerativeModel({ model: modelId, systemInstruction: systemPrompt });
  const result = await generativeModel.generateContent({
    contents: history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
  });
  return result.response.text() || "Sorry, I couldn't come up with a response — please try again.";
}
