import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-session";
import { handleApiError, fail } from "@/lib/api-utils";
import { ensureSchema } from "@/lib/db";
import { getBrandsForGeneric, isGenericCached } from "@/lib/brand-lookup";
import { COMMON_GENERICS } from "@/lib/common-generics";
import { isProviderConfigured } from "@/lib/ai";
import type { AiProvider } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

const BATCH_SIZE = 5;

// Prefer a cheap/fast model for bulk seeding — this makes ~60 calls, and the per-medicine
// AI cost adds up fast on a "deep reasoning" tier. Gemini Flash-Lite first (cheapest), then
// OpenAI's fast tier, since those were explicitly the two options requested; only falls back
// to Anthropic if neither is configured on this server at all.
function pickCheapProviderModel(): { provider: AiProvider; model: string } {
  if (isProviderConfigured("gemini")) return { provider: "gemini", model: "gemini-flash-lite-latest" };
  if (isProviderConfigured("openai")) return { provider: "openai", model: "gpt-4.1" };
  if (isProviderConfigured("anthropic")) return { provider: "anthropic", model: "claude-haiku-4-5-20251001" };
  throw new Error("No AI provider is configured on this server yet.");
}

// Idempotent/resumable by design: already-cached generics are skipped, so this can be safely
// re-run (e.g. after a timeout on a long list, or to pick up newly added COMMON_GENERICS
// entries) without redoing work or re-spending on AI calls.
export async function POST() {
  try {
    await ensureSchema();
    await requireAdminSession();

    let provider: AiProvider, model: string;
    try {
      ({ provider, model } = pickCheapProviderModel());
    } catch (err) {
      return fail((err as Error).message, 500);
    }

    let seeded = 0;
    let skipped = 0;
    let failed = 0;

    for (let i = 0; i < COMMON_GENERICS.length; i += BATCH_SIZE) {
      const batch = COMMON_GENERICS.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async (generic) => {
          try {
            if (await isGenericCached(generic)) return "skipped" as const;
            await getBrandsForGeneric(generic, provider, model, "India");
            return "seeded" as const;
          } catch (err) {
            console.error(`Failed to seed brands for "${generic}":`, err);
            return "failed" as const;
          }
        })
      );
      for (const r of results) {
        if (r === "seeded") seeded++;
        else if (r === "skipped") skipped++;
        else failed++;
      }
    }

    return NextResponse.json({ seeded, skipped, failed, total: COMMON_GENERICS.length });
  } catch (err) {
    return handleApiError(err);
  }
}
