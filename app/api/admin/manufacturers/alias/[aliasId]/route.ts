import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Removes a single alias from its manufacturer ("unmerge" a mis-clustered name). If that was
// the manufacturer's last alias, the now-empty canonical is removed too, so it doesn't linger
// as a dead entry with no way to match anything. To actually re-track that name as its own
// distinct manufacturer, re-add it via POST /api/admin/manufacturers.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/manufacturers/alias/[aliasId]">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { aliasId } = await ctx.params;

    const rows = await sql`DELETE FROM manufacturer_aliases WHERE id = ${aliasId} RETURNING canonical_id`;
    if (rows.length === 0) return fail("Alias not found", 404);

    const remaining = await sql`SELECT 1 FROM manufacturer_aliases WHERE canonical_id = ${rows[0].canonical_id}`;
    if (remaining.length === 0) {
      await sql`DELETE FROM manufacturer_canonical WHERE id = ${rows[0].canonical_id}`;
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
