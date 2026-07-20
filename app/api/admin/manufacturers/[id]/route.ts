import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Deletes the manufacturer and all its aliases (ON DELETE CASCADE). Doctor priorities that
// pointed at it via canonical_manufacturer_id fall back to unranked (ON DELETE SET NULL) —
// they keep their raw manufacturer text, just lose the canonical match until re-saved.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/manufacturers/[id]">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { id } = await ctx.params;
    const rows = await sql`DELETE FROM manufacturer_canonical WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) return fail("Manufacturer not found", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
