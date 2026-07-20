import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession, requireApprovedSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { isValidDrugClass, COMMON_PRIORITY_KEY } from "@/lib/drug-classes";
import { resolveManufacturer } from "@/lib/manufacturer-canon";
import type { BrandPriorityEntry } from "@/lib/types";

export const runtime = "nodejs";

// Groups the doctor's flat priority rows back into one list per drug_class ('' = common).
export async function GET() {
  try {
    await ensureSchema();
    const session = await requireSession();
    const rows = await sql`
      SELECT drug_class, manufacturer, priority FROM doctor_brand_priorities
      WHERE doctor_id = ${session.doctorId}
      ORDER BY drug_class ASC, priority ASC, manufacturer ASC
    `;
    const byClass = new Map<string, BrandPriorityEntry[]>();
    for (const r of rows) {
      const list = byClass.get(r.drug_class) ?? [];
      list.push({ manufacturer: r.manufacturer, priority: r.priority });
      byClass.set(r.drug_class, list);
    }
    const lists = Array.from(byClass.entries()).map(([drug_class, priorities]) => ({ drug_class, priorities }));
    return NextResponse.json({ lists });
  } catch (err) {
    return handleApiError(err);
  }
}

// Replaces the entire priority list for one drug_class (or the common list, drug_class="").
export async function PUT(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const { drug_class, priorities } = await req.json();
    if (drug_class !== COMMON_PRIORITY_KEY && !isValidDrugClass(drug_class)) {
      return fail("Invalid drug class");
    }
    if (!Array.isArray(priorities)) return fail("priorities must be an array");
    const cleaned = priorities
      .filter((p): p is BrandPriorityEntry => !!p && typeof p.manufacturer === "string" && p.manufacturer.trim())
      .map((p) => ({ manufacturer: p.manufacturer.trim(), priority: Math.max(1, Math.round(Number(p.priority) || 1)) }));

    await sql`
      DELETE FROM doctor_brand_priorities WHERE doctor_id = ${session.doctorId} AND drug_class = ${drug_class}
    `;
    for (const p of cleaned) {
      const canonical = await resolveManufacturer(p.manufacturer);
      await sql`
        INSERT INTO doctor_brand_priorities (doctor_id, drug_class, manufacturer, priority, canonical_manufacturer_id)
        VALUES (${session.doctorId}, ${drug_class}, ${p.manufacturer}, ${p.priority}, ${canonical.id})
      `;
    }
    return NextResponse.json({ drug_class, priorities: cleaned });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireApprovedSession();
    const drugClass = req.nextUrl.searchParams.get("drug_class") ?? "";
    if (drugClass !== COMMON_PRIORITY_KEY && !isValidDrugClass(drugClass)) return fail("Invalid drug class");
    await sql`DELETE FROM doctor_brand_priorities WHERE doctor_id = ${session.doctorId} AND drug_class = ${drugClass}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
