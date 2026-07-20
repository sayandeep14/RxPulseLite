// Curated model catalog per AI provider. Plain data only (no SDK imports) so this
// is safe to import from both client and server code.
import type { AiProvider } from "@/lib/types";

export type ModelTier = "fast" | "balanced" | "deep";

export type ModelOption = {
  id: string;
  label: string;
  tier: ModelTier;
  description: string;
};

export const TIER_LABELS: Record<ModelTier, string> = {
  fast: "Fast",
  balanced: "Balanced",
  deep: "Deep reasoning",
};

export const MODEL_CATALOG: Record<AiProvider, ModelOption[]> = {
  anthropic: [
    {
      id: "claude-haiku-4-5-20251001",
      label: "Claude Haiku 4.5",
      tier: "fast",
      description: "Fastest, good for routine intake",
    },
    {
      id: "claude-sonnet-5",
      label: "Claude Sonnet 5",
      tier: "balanced",
      description: "Balanced speed and reasoning — recommended default",
    },
    {
      id: "claude-opus-4-8",
      label: "Claude Opus 4.8",
      tier: "deep",
      description: "Deepest reasoning for complex or ambiguous cases, slower",
    },
  ],
  openai: [
    {
      id: "gpt-4.1",
      label: "GPT-4.1",
      tier: "fast",
      description: "Fast and reliable for routine intake",
    },
    {
      id: "gpt-5.5",
      label: "GPT-5.5",
      tier: "balanced",
      description: "Balanced speed and reasoning — recommended default",
    },
    {
      id: "o3",
      label: "OpenAI o3",
      tier: "deep",
      description: "Dedicated reasoning model for complex or ambiguous cases, slower",
    },
  ],
  gemini: [
    {
      id: "gemini-flash-lite-latest",
      label: "Gemini Flash-Lite",
      tier: "fast",
      description: "Fastest, good for routine intake",
    },
    {
      id: "gemini-flash-latest",
      label: "Gemini Flash",
      tier: "balanced",
      description: "Balanced speed and reasoning — recommended default",
    },
    {
      id: "gemini-3.1-pro-preview",
      label: "Gemini 3.1 Pro (preview)",
      tier: "deep",
      description: "Deepest reasoning for complex or ambiguous cases, noticeably slower",
    },
  ],
};

export const DEFAULT_MODEL: Record<AiProvider, string> = {
  anthropic: "claude-sonnet-5",
  openai: "gpt-5.5",
  gemini: "gemini-flash-latest",
};

export function isValidModel(provider: AiProvider, model: string): boolean {
  return MODEL_CATALOG[provider].some((m) => m.id === model);
}

export function modelLabel(provider: AiProvider, model: string): string {
  return MODEL_CATALOG[provider].find((m) => m.id === model)?.label ?? model;
}
