import { NextResponse } from "next/server";
import { requireSession } from "@/lib/session";
import { handleApiError } from "@/lib/api-utils";
import { configuredProviders, PROVIDER_LABELS } from "@/lib/ai";
import { MODEL_CATALOG } from "@/lib/ai-models";
import type { AiProvider } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireSession();
    const configured = configuredProviders();
    const providers = (Object.keys(PROVIDER_LABELS) as AiProvider[]).map((id) => ({
      id,
      label: PROVIDER_LABELS[id],
      configured: configured.includes(id),
      models: MODEL_CATALOG[id],
    }));
    return NextResponse.json({ providers });
  } catch (err) {
    return handleApiError(err);
  }
}
