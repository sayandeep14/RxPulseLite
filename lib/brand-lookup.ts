import { sql } from "@/lib/db";
import { callAnthropicSimpleChat } from "@/lib/ai/anthropic";
import { callOpenAiSimpleChat } from "@/lib/ai/openai";
import { callGeminiSimpleChat } from "@/lib/ai/gemini";
import { DRUG_CLASSES, isValidDrugClass, COMMON_PRIORITY_KEY } from "@/lib/drug-classes";
import { resolveManufacturer } from "@/lib/manufacturer-canon";
import type { AiProvider, BrandOption } from "@/lib/types";

export function normalizeGenericName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function buildBrandLookupPrompt(countryHint?: string | null): string {
  return `You are a pharmaceutical reference assistant helping a doctor find branded equivalents of a generic medicine.

Respond with ONLY a single JSON object — no markdown fences, no explanation before or after. Exact shape:
{"drug_class": "<one of: ${DRUG_CLASSES.join(", ")}>", "brands": [{"brand_name": "...", "manufacturer": "..."}]}

Rules:
- List 5-10 real, commercially available branded formulations of the given generic medicine, from a variety of manufacturers.
- ${countryHint ? `The prescribing doctor practices in ${countryHint} — prioritize brands actually sold there.` : "Prefer internationally well-known brands."}
- If you are not genuinely confident a brand is real, leave it out rather than inventing one — an empty or short brands array is fine.
- drug_class must be exactly one of the listed options, whichever best fits this medicine.
- Output nothing but the JSON object.`;
}

function parseBrandLookupResponse(raw: string): { drug_class: string; brands: BrandOption[] } {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const parsed = JSON.parse(cleaned);
  const drug_class = isValidDrugClass(parsed.drug_class) ? parsed.drug_class : "Other";
  const brands: BrandOption[] = Array.isArray(parsed.brands)
    ? parsed.brands
        .filter((b: unknown): b is { brand_name: unknown; manufacturer: unknown } => !!b && typeof b === "object")
        .map((b: { brand_name: unknown; manufacturer: unknown }) => ({
          brand_name: String(b.brand_name ?? "").trim(),
          manufacturer: String(b.manufacturer ?? "").trim(),
        }))
        .filter((b: BrandOption) => b.brand_name)
    : [];
  return { drug_class, brands };
}

async function callBrandLookupAI(
  provider: AiProvider,
  model: string,
  genericName: string,
  countryHint?: string | null
): Promise<{ drug_class: string; brands: BrandOption[] }> {
  const systemPrompt = buildBrandLookupPrompt(countryHint);
  const history = [{ role: "user" as const, content: genericName }];
  const raw =
    provider === "openai"
      ? await callOpenAiSimpleChat(history, systemPrompt, model)
      : provider === "gemini"
      ? await callGeminiSimpleChat(history, systemPrompt, model)
      : await callAnthropicSimpleChat(history, systemPrompt, model);
  try {
    return parseBrandLookupResponse(raw);
  } catch {
    // A malformed AI response shouldn't break the flow — the doctor just sees no brand
    // suggestions and can still proceed with the generic medicine as before.
    return { drug_class: "Other", brands: [] };
  }
}

export async function isGenericCached(genericName: string): Promise<boolean> {
  const normalized = normalizeGenericName(genericName);
  if (!normalized) return false;
  const rows = await sql`SELECT 1 FROM medicine_brand_cache WHERE generic_name = ${normalized}`;
  return rows.length > 0;
}

// Cache is shared across all doctors (the brand facts don't depend on who's asking) —
// generated once per distinct generic name, reused forever after.
export async function getBrandsForGeneric(
  genericName: string,
  provider: AiProvider,
  model: string,
  countryHint?: string | null
): Promise<{ drug_class: string; brands: BrandOption[] }> {
  const normalized = normalizeGenericName(genericName);
  if (!normalized) return { drug_class: "Other", brands: [] };

  const cached = await sql`SELECT drug_class, brands FROM medicine_brand_cache WHERE generic_name = ${normalized}`;
  if (cached.length > 0) {
    return { drug_class: cached[0].drug_class, brands: cached[0].brands as BrandOption[] };
  }

  const result = await callBrandLookupAI(provider, model, genericName, countryHint);
  await sql`
    INSERT INTO medicine_brand_cache (generic_name, drug_class, brands)
    VALUES (${normalized}, ${result.drug_class}, ${JSON.stringify(result.brands)})
    ON CONFLICT (generic_name) DO NOTHING
  `;
  return result;
}

// Per-class list wins if the doctor has one for this drug_class; otherwise fall back to
// their common/default list; brands from a manufacturer with no priority entry sort after
// all prioritized ones. Ties (same priority number, or all-unranked) are randomized.
//
// Matching is by canonical manufacturer identity, not raw text: each brand's manufacturer
// string is resolved through the same canonicalizer used when the doctor saved their
// priorities (lib/manufacturer-canon.ts), so "GSK" and "GSK/Haleon" compare as an exact ID
// match rather than relying on substring luck at read time.
export async function sortBrandsForDoctor(
  brands: BrandOption[],
  drugClass: string,
  doctorId: number
): Promise<BrandOption[]> {
  if (brands.length === 0) return brands;

  const classRows = await sql`
    SELECT canonical_manufacturer_id, priority FROM doctor_brand_priorities
    WHERE doctor_id = ${doctorId} AND drug_class = ${drugClass} AND canonical_manufacturer_id IS NOT NULL
  `;
  const rows =
    classRows.length > 0
      ? classRows
      : await sql`
          SELECT canonical_manufacturer_id, priority FROM doctor_brand_priorities
          WHERE doctor_id = ${doctorId} AND drug_class = ${COMMON_PRIORITY_KEY} AND canonical_manufacturer_id IS NOT NULL
        `;

  const priorityByCanonicalId = new Map<number, number>();
  for (const r of rows as { canonical_manufacturer_id: number; priority: number }[]) {
    priorityByCanonicalId.set(r.canonical_manufacturer_id, r.priority);
  }

  const withRank = await Promise.all(
    brands.map(async (b) => {
      const canonical = await resolveManufacturer(b.manufacturer);
      return {
        brand: b,
        rank: priorityByCanonicalId.get(canonical.id) ?? Number.MAX_SAFE_INTEGER,
        shuffleKey: Math.random(),
      };
    })
  );
  withRank.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.shuffleKey - b.shuffleKey));
  return withRank.map((w) => w.brand);
}
