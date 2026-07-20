import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireSession } from "@/lib/session";
import { fail, handleApiError } from "@/lib/api-utils";
import { getBrandsForGeneric, sortBrandsForDoctor } from "@/lib/brand-lookup";
import { DEFAULT_MODEL } from "@/lib/ai-models";
import type { AiProvider } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requireSession();
    const generic = req.nextUrl.searchParams.get("generic")?.trim() ?? "";
    if (!generic) return fail("Missing generic medicine name");

    const doctorRows = await sql`
      SELECT preferred_provider, preferred_model, country FROM doctors WHERE id = ${session.doctorId}
    `;
    const doctor = doctorRows[0];
    const provider = doctor.preferred_provider as AiProvider;
    const model: string = doctor.preferred_model || DEFAULT_MODEL[provider];

    const { drug_class, brands } = await getBrandsForGeneric(generic, provider, model, doctor.country);
    const sorted = await sortBrandsForDoctor(brands, drug_class, session.doctorId);

    return NextResponse.json({ drug_class, brands: sorted });
  } catch (err) {
    return handleApiError(err);
  }
}
