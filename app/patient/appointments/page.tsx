"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageSpinner } from "@/components/Spinner";
import { Badge } from "@/components/Badge";
import { listMyAppointments } from "@/lib/patient-api-client";
import type { Consultation } from "@/lib/types";

function statusBadge(a: Consultation) {
  if (a.appointment_status === "pending") return <Badge tone="amber">Awaiting doctor</Badge>;
  if (a.appointment_status === "declined") return <Badge>Declined</Badge>;
  if (a.status === "completed") return <Badge tone="teal">Completed</Badge>;
  if (a.status === "ready_for_review") return <Badge tone="green">With doctor</Badge>;
  return <Badge tone="amber">In progress</Badge>;
}

export default function PatientAppointmentsPage() {
  const [appointments, setAppointments] = useState<Consultation[] | null>(null);

  useEffect(() => {
    listMyAppointments().then((d) => setAppointments(d.appointments));
  }, []);

  if (!appointments) return <PageSpinner />;

  return (
    <div className="flex-1 p-8 max-w-3xl mx-auto w-full">
      <h1 className="text-2xl font-semibold">Your appointments</h1>
      <p className="text-slate-500 mt-1">Track requests you've sent to doctors.</p>

      {appointments.length === 0 ? (
        <div className="mt-8">
          <p className="text-sm text-slate-400">No appointments yet.</p>
          <Link href="/patient/doctors" className="text-sm text-teal-700 font-medium mt-1 inline-block">
            + Find a doctor
          </Link>
        </div>
      ) : (
        <div className="space-y-2 mt-6">
          {appointments.map((a) => (
            <Link
              key={a.id}
              href={`/patient/appointments/${a.id}`}
              className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-teal-300 transition-colors"
            >
              <div>
                <p className="text-sm font-medium">{a.doctor_name}</p>
                <p className="text-xs text-slate-400">
                  {a.doctor_specialty}
                  {a.preferred_time ? ` · Preferred: ${a.preferred_time}` : ""}
                </p>
              </div>
              {statusBadge(a)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
