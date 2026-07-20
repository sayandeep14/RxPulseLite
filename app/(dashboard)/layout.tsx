import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql, ensureSchema, DOCTOR_SAFE_FIELDS } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { PatientSidebar } from "@/components/PatientSidebar";
import type { Doctor } from "@/lib/types";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  await ensureSchema();
  const rows = await sql`SELECT ${sql.unsafe(DOCTOR_SAFE_FIELDS)} FROM doctors WHERE id = ${session.doctorId}`;
  if (rows.length === 0) redirect("/login");
  const doctor = rows[0] as Doctor;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar doctor={doctor} />
      {!doctor.is_approved && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-sm text-amber-800">
          Your account is pending admin approval. You can browse the app, but actions (starting consultations,
          signing prescriptions, etc.) are disabled until approved.
        </div>
      )}
      <div className="flex flex-1">
        <PatientSidebar />
        <main className="flex-1 flex flex-col min-w-0">{children}</main>
      </div>
    </div>
  );
}
