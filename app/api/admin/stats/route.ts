import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { requireAdminSession } from "@/lib/admin-session";
import { handleApiError } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET() {
  try {
    await ensureSchema();
    await requireAdminSession();
    const [doctors, activeDoctors, patients, activePatients, consultations, prescriptions] = await Promise.all([
      sql`SELECT count(*)::int AS n FROM doctors`,
      sql`SELECT count(*)::int AS n FROM doctors WHERE is_active = true`,
      sql`SELECT count(*)::int AS n FROM patient_accounts`,
      sql`SELECT count(*)::int AS n FROM patient_accounts WHERE is_active = true`,
      sql`SELECT count(*)::int AS n FROM consultations`,
      sql`SELECT count(*)::int AS n FROM prescriptions`,
    ]);
    return NextResponse.json({
      stats: {
        doctors: doctors[0].n,
        activeDoctors: activeDoctors[0].n,
        patients: patients[0].n,
        activePatients: activePatients[0].n,
        consultations: consultations[0].n,
        prescriptions: prescriptions[0].n,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
