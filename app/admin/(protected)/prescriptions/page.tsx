"use client";

import { useEffect, useState } from "react";
import { PageSpinner } from "@/components/Spinner";
import { listAdminPrescriptions, type AdminPrescription } from "@/lib/admin-api-client";

export default function AdminPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<AdminPrescription[] | null>(null);

  useEffect(() => {
    listAdminPrescriptions().then((d) => setPrescriptions(d.prescriptions));
  }, []);

  if (!prescriptions) return <PageSpinner />;

  return (
    <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
      <h1 className="text-2xl font-semibold text-slate-800">Prescriptions</h1>
      <p className="text-slate-500 mt-1">View-only — most recent 200 system-wide. Admin cannot create or edit prescriptions.</p>

      <div className="mt-6 space-y-2">
        {prescriptions.length === 0 && <p className="text-sm text-slate-400">No prescriptions yet.</p>}
        {prescriptions.map((p) => (
          <div key={p.id} className="bg-white border border-slate-200 rounded-lg px-4 py-3">
            <p className="text-sm font-medium">
              {p.patient_name} <span className="text-slate-400 font-normal">— {p.diagnosis}</span>
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Signed by {p.doctor_name} ({p.doctor_specialty}) · {new Date(p.created_at).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
