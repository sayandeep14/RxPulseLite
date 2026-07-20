import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";
import { normalizeManufacturerName } from "@/lib/manufacturer-canon";

export const runtime = "nodejs";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/admin/manufacturers/[id]/aliases">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { id } = await ctx.params;
    const { alias } = await req.json();
    if (!alias || !String(alias).trim()) return fail("Alias is required");

    const canon = await sql`SELECT id FROM manufacturer_canonical WHERE id = ${id}`;
    if (canon.length === 0) return fail("Manufacturer not found", 404);

    const normalized = normalizeManufacturerName(String(alias));
    const existing = await sql`SELECT canonical_id FROM manufacturer_aliases WHERE alias_normalized = ${normalized}`;
    if (existing.length > 0) return fail("That alias is already linked to a manufacturer");

    const rows = await sql`
      INSERT INTO manufacturer_aliases (canonical_id, alias_normalized, alias_display)
      VALUES (${id}, ${normalized}, ${String(alias).trim()})
      RETURNING id, alias_display
    `;
    return NextResponse.json({ alias: rows[0] });
  } catch (err) {
    return handleApiError(err);
  }
}
