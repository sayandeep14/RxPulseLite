import { sql } from "@/lib/db";

export function normalizeManufacturerName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export type CanonicalManufacturer = { id: number; canonical_name: string };

let seedReady: Promise<void> | null = null;
function ensureManufacturerSeedData(): Promise<void> {
  if (!seedReady) seedReady = seedManufacturerAliases();
  return seedReady;
}

// Resolves a raw manufacturer string (as typed by a doctor, or returned by the AI) to one
// canonical identity: exact alias match first, then a fuzzy substring match against known
// aliases (so a first-time-seen variant still clusters correctly), and only creates a brand
// new canonical if nothing plausible is found. Every resolution that isn't an exact hit
// grows the alias table, which is the "auto-improves over time" behavior.
export async function resolveManufacturer(rawName: string): Promise<CanonicalManufacturer> {
  await ensureManufacturerSeedData();
  const normalized = normalizeManufacturerName(rawName);

  const exact = await sql`
    SELECT c.id, c.canonical_name FROM manufacturer_aliases a
    JOIN manufacturer_canonical c ON c.id = a.canonical_id
    WHERE a.alias_normalized = ${normalized}
  `;
  if (exact.length > 0) return exact[0] as CanonicalManufacturer;

  if (normalized.length >= 3) {
    const all = await sql`SELECT canonical_id, alias_normalized FROM manufacturer_aliases`;
    const match = (all as { canonical_id: number; alias_normalized: string }[]).find(
      (a) => a.alias_normalized.length >= 3 && (normalized.includes(a.alias_normalized) || a.alias_normalized.includes(normalized))
    );
    if (match) {
      await sql`
        INSERT INTO manufacturer_aliases (canonical_id, alias_normalized, alias_display)
        VALUES (${match.canonical_id}, ${normalized}, ${rawName.trim()})
        ON CONFLICT (alias_normalized) DO NOTHING
      `;
      const canon = await sql`SELECT id, canonical_name FROM manufacturer_canonical WHERE id = ${match.canonical_id}`;
      return canon[0] as CanonicalManufacturer;
    }
  }

  const created = await sql`
    INSERT INTO manufacturer_canonical (canonical_name) VALUES (${rawName.trim()}) RETURNING id, canonical_name
  `;
  await sql`
    INSERT INTO manufacturer_aliases (canonical_id, alias_normalized, alias_display)
    VALUES (${created[0].id}, ${normalized}, ${rawName.trim()})
    ON CONFLICT (alias_normalized) DO NOTHING
  `;
  return created[0] as CanonicalManufacturer;
}

// Hand-written starter aliases for well-known manufacturers — general public knowledge, not
// scraped from anywhere. Each group is only seeded if none of its aliases already exist, so
// this is safe to call on every server start and won't clobber admin edits.
const MANUFACTURER_SEED: { canonical: string; aliases: string[] }[] = [
  { canonical: "GSK", aliases: ["GSK", "GSK/Haleon", "GlaxoSmithKline", "Glaxo SmithKline", "GSK Pharmaceuticals"] },
  { canonical: "Cipla", aliases: ["Cipla", "Cipla Ltd", "Cipla Limited"] },
  { canonical: "Sun Pharma", aliases: ["Sun Pharma", "Sun Pharmaceutical Industries", "Sun Pharmaceutical Industries Ltd"] },
  { canonical: "Dr. Reddy's", aliases: ["Dr. Reddy's", "Dr Reddy's Laboratories", "Dr. Reddys", "Dr Reddys", "Dr. Reddy's Laboratories"] },
  { canonical: "Mankind Pharma", aliases: ["Mankind", "Mankind Pharma", "Mankind Pharma Ltd"] },
  { canonical: "Abbott", aliases: ["Abbott", "Abbott India", "Abbott Laboratories", "Abbott Healthcare"] },
  { canonical: "Pfizer", aliases: ["Pfizer", "Pfizer Inc", "Pfizer Limited", "Pfizer Inc."] },
  { canonical: "Johnson & Johnson", aliases: ["Johnson & Johnson", "J&J", "Johnson and Johnson", "Kenvue", "Johnson & Johnson (Kenvue)"] },
  { canonical: "Novartis", aliases: ["Novartis", "Novartis AG", "Novartis India"] },
  { canonical: "Lupin", aliases: ["Lupin", "Lupin Limited", "Lupin Ltd"] },
  { canonical: "Zydus", aliases: ["Zydus", "Zydus Lifesciences", "Zydus Cadila", "Cadila Healthcare"] },
  { canonical: "Torrent Pharmaceuticals", aliases: ["Torrent Pharma", "Torrent Pharmaceuticals"] },
  { canonical: "Alkem Laboratories", aliases: ["Alkem", "Alkem Laboratories", "Alkem Labs"] },
  { canonical: "Micro Labs", aliases: ["Micro Labs", "Micro Labs Ltd"] },
  { canonical: "Intas Pharmaceuticals", aliases: ["Intas", "Intas Pharmaceuticals"] },
  { canonical: "Glenmark Pharmaceuticals", aliases: ["Glenmark", "Glenmark Pharmaceuticals"] },
  { canonical: "Aristo Pharmaceuticals", aliases: ["Aristo", "Aristo Pharmaceuticals"] },
  { canonical: "Emcure Pharmaceuticals", aliases: ["Emcure", "Emcure Pharmaceuticals"] },
  { canonical: "Macleods Pharmaceuticals", aliases: ["Macleods", "Macleods Pharmaceuticals"] },
  { canonical: "Wockhardt", aliases: ["Wockhardt", "Wockhardt Ltd"] },
  { canonical: "Biocon", aliases: ["Biocon", "Biocon Limited"] },
  { canonical: "Merck", aliases: ["Merck", "Merck & Co", "MSD", "Merck Sharp & Dohme"] },
  { canonical: "Sanofi", aliases: ["Sanofi", "Sanofi India", "Sanofi Aventis"] },
  { canonical: "Bayer", aliases: ["Bayer", "Bayer AG", "Bayer Pharmaceuticals"] },
  { canonical: "AstraZeneca", aliases: ["AstraZeneca", "Astra Zeneca"] },
  { canonical: "Teva Pharmaceuticals", aliases: ["Teva", "Teva Pharmaceuticals"] },
  { canonical: "Mylan/Viatris", aliases: ["Mylan", "Viatris", "Mylan Pharmaceuticals"] },
  { canonical: "Piramal Pharma", aliases: ["Piramal", "Piramal Pharma", "Piramal Healthcare"] },
  { canonical: "USV Pharmaceuticals", aliases: ["USV", "USV Pharmaceuticals", "USV Ltd"] },
];

export async function seedManufacturerAliases(): Promise<void> {
  for (const group of MANUFACTURER_SEED) {
    const normalizedAliases = group.aliases.map(normalizeManufacturerName);
    const existing = await sql`
      SELECT 1 FROM manufacturer_aliases WHERE alias_normalized = ANY(${normalizedAliases})
    `;
    if (existing.length > 0) continue;

    const created = await sql`
      INSERT INTO manufacturer_canonical (canonical_name) VALUES (${group.canonical}) RETURNING id
    `;
    for (let i = 0; i < group.aliases.length; i++) {
      await sql`
        INSERT INTO manufacturer_aliases (canonical_id, alias_normalized, alias_display)
        VALUES (${created[0].id}, ${normalizedAliases[i]}, ${group.aliases[i]})
        ON CONFLICT (alias_normalized) DO NOTHING
      `;
    }
  }
}
