import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { fail, handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Moves every alias (including the source's own canonical name, re-added as an alias) from
// the source manufacturer onto the target, then removes the now-empty source. Doctor
// priorities already saved against the source's canonical_manufacturer_id keep working —
// they're just not automatically repointed to the target (an admin re-merge doesn't rewrite
// history; doctors re-save if they want the merged identity reflected).
export async function POST(req: NextRequest, ctx: RouteContext<"/api/admin/manufacturers/[id]/merge-into">) {
  try {
    await ensureSchema();
    await requireAdminSession();
    const { id } = await ctx.params;
    const { targetId } = await req.json();
    if (!targetId) return fail("targetId is required");
    if (String(targetId) === String(id)) return fail("Can't merge a manufacturer into itself");

    const [source, target] = await Promise.all([
      sql`SELECT id, canonical_name FROM manufacturer_canonical WHERE id = ${id}`,
      sql`SELECT id FROM manufacturer_canonical WHERE id = ${targetId}`,
    ]);
    if (source.length === 0 || target.length === 0) return fail("Manufacturer not found", 404);

    await sql`UPDATE manufacturer_aliases SET canonical_id = ${targetId} WHERE canonical_id = ${id}`;
    await sql`DELETE FROM manufacturer_canonical WHERE id = ${id}`;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
