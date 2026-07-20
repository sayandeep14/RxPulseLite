import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Suggests known canonical manufacturer names as a doctor types into a priority list —
// matches against both canonical names and aliases, so typing "Haleon" still surfaces "GSK".
export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    await requireSession();
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (q.length < 1) return NextResponse.json({ suggestions: [] });

    const rows = await sql`
      SELECT DISTINCT c.canonical_name FROM manufacturer_canonical c
      LEFT JOIN manufacturer_aliases a ON a.canonical_id = c.id
      WHERE c.canonical_name ILIKE ${"%" + q + "%"} OR a.alias_display ILIKE ${"%" + q + "%"}
      ORDER BY c.canonical_name ASC
      LIMIT 10
    `;
    return NextResponse.json({ suggestions: rows.map((r) => r.canonical_name) });
  } catch (err) {
    return handleApiError(err);
  }
}
