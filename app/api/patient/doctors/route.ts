import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema, DOCTOR_PUBLIC_FIELDS } from "@/lib/db";
import { requirePatientSession } from "@/lib/patient-session";
import { handleApiError } from "@/lib/api-utils";
import { haversineKm } from "@/lib/google-places";
import type { PublicDoctor } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await ensureSchema();
    const session = await requirePatientSession();
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const nearMe = req.nextUrl.searchParams.get("nearMe") === "1";

    const accountRows = await sql`
      SELECT country, city, latitude, longitude FROM patient_accounts WHERE id = ${session.patientAccountId}
    `;
    const account = accountRows[0];

    // Default ordering surfaces doctors in the patient's own city, then country, before
    // everyone else — without hiding anyone. This SQL ordering is the fallback used when the
    // patient hasn't geocoded their location (see distance re-sort below, which takes over
    // once real coordinates are available on both sides). nearMe=1 filters down to same-country.
    const doctors = q
      ? await sql`
          SELECT ${sql.unsafe(DOCTOR_PUBLIC_FIELDS)} FROM doctors
          WHERE is_active = true
            AND (name ILIKE ${"%" + q + "%"} OR specialty ILIKE ${"%" + q + "%"} OR designation ILIKE ${"%" + q + "%"}
            OR country ILIKE ${"%" + q + "%"} OR city ILIKE ${"%" + q + "%"})
          ORDER BY
            (city IS NOT DISTINCT FROM ${account?.city ?? null}) DESC,
            (country IS NOT DISTINCT FROM ${account?.country ?? null}) DESC,
            name ASC
        `
      : nearMe && account?.country
      ? await sql`
          SELECT ${sql.unsafe(DOCTOR_PUBLIC_FIELDS)} FROM doctors
          WHERE is_active = true AND country = ${account.country}
          ORDER BY (city IS NOT DISTINCT FROM ${account.city ?? null}) DESC, name ASC
        `
      : await sql`
          SELECT ${sql.unsafe(DOCTOR_PUBLIC_FIELDS)} FROM doctors
          WHERE is_active = true
          ORDER BY
            (city IS NOT DISTINCT FROM ${account?.city ?? null}) DESC,
            (country IS NOT DISTINCT FROM ${account?.country ?? null}) DESC,
            name ASC
        `;

    // With real coordinates on both sides, rank by actual distance instead of exact-string
    // city/country matching — nearest doctors first, doctors we can't place pushed to the end.
    let result = doctors as PublicDoctor[];
    if (account?.latitude != null && account?.longitude != null) {
      result = result
        .map((d) => ({
          ...d,
          distance_km:
            d.latitude != null && d.longitude != null
              ? Math.round(haversineKm(account.latitude, account.longitude, d.latitude, d.longitude) * 10) / 10
              : undefined,
        }))
        .sort((a, b) => {
          if (a.distance_km === undefined && b.distance_km === undefined) return a.name.localeCompare(b.name);
          if (a.distance_km === undefined) return 1;
          if (b.distance_km === undefined) return -1;
          return a.distance_km - b.distance_km;
        });
    }

    return NextResponse.json({ doctors: result });
  } catch (err) {
    return handleApiError(err);
  }
}
