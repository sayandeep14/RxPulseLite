import { NextResponse } from "next/server";
import { clearPatientSessionCookie } from "@/lib/patient-session";

export const runtime = "nodejs";

export async function POST() {
  await clearPatientSessionCookie();
  return NextResponse.json({ ok: true });
}
