"use client";

import { useEffect, useState } from "react";
import { PageSpinner } from "@/components/Spinner";
import { Badge } from "@/components/Badge";
import { listAdminConsultations, type AdminConsultation } from "@/lib/admin-api-client";

export default function AdminConsultationsPage() {
  const [consultations, setConsultations] = useState<AdminConsultation[] | null>(null);

  useEffect(() => {
    listAdminConsultations().then((d) => setConsultations(d.consultations));
  }, []);

  if (!consultations) return <PageSpinner />;

  return (
    <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
      <h1 className="text-2xl font-semibold text-slate-800">Consultations</h1>
      <p className="text-slate-500 mt-1">View-only — most recent 200 system-wide.</p>

      <div className="mt-6 space-y-2">
        {consultations.length === 0 && <p className="text-sm text-slate-400">No consultations yet.</p>}
        {consultations.map((c) => (
          <div key={c.id} className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                {c.patient_name} <span className="text-slate-400 font-normal">with</span> {c.doctor_name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {c.doctor_specialty} · {c.initiated_by === "patient" ? "Patient-booked" : "Doctor-initiated"} ·{" "}
                {new Date(c.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {c.appointment_status && <Badge tone="amber">{c.appointment_status}</Badge>}
              <Badge tone={c.status === "completed" ? "teal" : c.status === "ready_for_review" ? "green" : "slate"}>
                {c.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
