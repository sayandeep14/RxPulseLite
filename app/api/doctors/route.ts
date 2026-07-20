import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, DOCTOR_PUBLIC_FIELDS } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

// Doctor-facing directory search — used to pick a colleague to refer a case to.
export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

    const doctors = q
      ? await sql`
          SELECT ${sql.unsafe(DOCTOR_PUBLIC_FIELDS)} FROM doctors
          WHERE id != ${session.doctorId}
            AND (name ILIKE ${"%" + q + "%"} OR specialty ILIKE ${"%" + q + "%"} OR designation ILIKE ${"%" + q + "%"})
          ORDER BY name ASC LIMIT 20
        `
      : await sql`
          SELECT ${sql.unsafe(DOCTOR_PUBLIC_FIELDS)} FROM doctors WHERE id != ${session.doctorId}
          ORDER BY name ASC LIMIT 20
        `;

    return NextResponse.json({ doctors });
  } catch (err) {
    return handleApiError(err);
  }
}
