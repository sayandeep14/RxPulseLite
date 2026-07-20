import type { AiProvider, AiTurn, ChatMessage } from "@/lib/types";
import { DEFAULT_MODEL, isValidModel } from "@/lib/ai-models";
import { callAnthropic, callAnthropicSimpleChat, isAnthropicConfigured } from "./anthropic";
import { callOpenAi, callOpenAiSimpleChat, isOpenAiConfigured } from "./openai";
import { callGemini, callGeminiSimpleChat, isGeminiConfigured } from "./gemini";
import { REMEDY_SYSTEM_PROMPT } from "./schema";

export { buildPatientContext } from "./schema";

export const PROVIDER_LABELS: Record<AiProvider, string> = {
  anthropic: "Claude (Anthropic)",
  openai: "ChatGPT (OpenAI)",
  gemini: "Gemini (Google)",
};

export function isProviderConfigured(provider: AiProvider): boolean {
  if (provider === "anthropic") return isAnthropicConfigured();
  if (provider === "openai") return isOpenAiConfigured();
  return isGeminiConfigured();
}

export function configuredProviders(): AiProvider[] {
  return (["anthropic", "openai", "gemini"] as AiProvider[]).filter(isProviderConfigured);
}

export async function callClinicalAI(
  provider: AiProvider,
  history: ChatMessage[],
  patientContext: string,
  model?: string
): Promise<AiTurn> {
  if (!isProviderConfigured(provider)) {
    throw new Error(
      `${PROVIDER_LABELS[provider]} isn't configured on this server yet. Ask your admin to add the API key, or pick a different provider in Settings.`
    );
  }
  const resolvedModel = model && isValidModel(provider, model) ? model : DEFAULT_MODEL[provider];
  if (provider === "openai") return callOpenAi(history, patientContext, resolvedModel);
  if (provider === "gemini") return callGemini(history, patientContext, resolvedModel);
  return callAnthropic(history, patientContext, resolvedModel);
}

// Home remedies chat — plain-text, non-diagnostic, patient-facing. Auto-picks whichever
// provider is configured on the server since this chat isn't tied to a specific doctor.
export async function callRemedyChat(history: ChatMessage[]): Promise<string> {
  const provider = configuredProviders()[0];
  if (!provider) {
    throw new Error("No AI provider is configured on this server yet.");
  }
  const model = DEFAULT_MODEL[provider];
  if (provider === "openai") return callOpenAiSimpleChat(history, REMEDY_SYSTEM_PROMPT, model);
  if (provider === "gemini") return callGeminiSimpleChat(history, REMEDY_SYSTEM_PROMPT, model);
  return callAnthropicSimpleChat(history, REMEDY_SYSTEM_PROMPT, model);
}
