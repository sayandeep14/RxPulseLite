import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { normalizeManufacturerName } from "@/lib/manufacturer-canon";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSchema();
    await requireAdminSession();
    const rows = await sql`
      SELECT c.id AS canonical_id, c.canonical_name, a.id AS alias_id, a.alias_display
      FROM manufacturer_canonical c
      LEFT JOIN manufacturer_aliases a ON a.canonical_id = c.id
      ORDER BY c.canonical_name ASC, a.alias_display ASC
    `;
    type Entry = { id: number; canonical_name: string; aliases: { id: number; alias: string }[] };
    const byCanonical = new Map<number, Entry>();
    for (const r of rows) {
      const entry: Entry =
        byCanonical.get(r.canonical_id) ?? { id: r.canonical_id, canonical_name: r.canonical_name, aliases: [] };
      if (r.alias_id) entry.aliases.push({ id: r.alias_id, alias: r.alias_display });
      byCanonical.set(r.canonical_id, entry);
    }
    return NextResponse.json({ manufacturers: Array.from(byCanonical.values()) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { canonical_name, aliases } = await req.json();
    if (!canonical_name || !String(canonical_name).trim()) return fail("Name is required");

    const created = await sql`
      INSERT INTO manufacturer_canonical (canonical_name) VALUES (${String(canonical_name).trim()}) RETURNING id, canonical_name
    `;
    const allAliases = [String(canonical_name).trim(), ...(Array.isArray(aliases) ? aliases : [])];
    for (const alias of allAliases) {
      const normalized = normalizeManufacturerName(String(alias));
      if (!normalized) continue;
      await sql`
        INSERT INTO manufacturer_aliases (canonical_id, alias_normalized, alias_display)
        VALUES (${created[0].id}, ${normalized}, ${String(alias).trim()})
        ON CONFLICT (alias_normalized) DO NOTHING
      `;
    }
    return NextResponse.json({ manufacturer: created[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
