import { redirect } from "next/navigation";
import { getPatientSession } from "@/lib/patient-session";
import { sql, ensureSchema, PATIENT_ACCOUNT_SAFE_FIELDS } from "@/lib/db";
import { PatientNavbar } from "@/components/PatientNavbar";
import type { PatientAccount } from "@/lib/types";

export default async function PatientLayout({ children }: { children: React.ReactNode }) {
  const session = await getPatientSession();
  if (!session) redirect("/login");

  await ensureSchema();
  const rows = await sql`
    SELECT ${sql.unsafe(PATIENT_ACCOUNT_SAFE_FIELDS)} FROM patient_accounts WHERE id = ${session.patientAccountId}
  `;
  if (rows.length === 0) redirect("/login");
  const patient = rows[0] as PatientAccount;

  return (
    <div className="min-h-screen flex flex-col">
      <PatientNavbar patient={patient} />
      {!patient.is_approved && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-sm text-amber-800">
          Your account is pending admin approval. You can browse the app, but actions (booking appointments, chat,
          etc.) are disabled until approved.
        </div>
      )}
      <main className="flex-1 flex flex-col min-w-0">{children}</main>
    </div>
  );
}
