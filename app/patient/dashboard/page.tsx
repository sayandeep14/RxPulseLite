"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { PageSpinner } from "@/components/Spinner";
import { Badge } from "@/components/Badge";
import { getCurrentPatient, listMyAppointments } from "@/lib/patient-api-client";
import type { Consultation, PatientAccount } from "@/lib/types";

function statusBadge(a: Consultation) {
  if (a.appointment_status === "pending") return <Badge tone="amber">Awaiting doctor</Badge>;
  if (a.appointment_status === "declined") return <Badge>Declined</Badge>;
  if (a.status === "completed") return <Badge tone="teal">Completed</Badge>;
  if (a.status === "ready_for_review") return <Badge tone="green">With doctor</Badge>;
  return <Badge tone="amber">In progress</Badge>;
}

export default function PatientDashboardPage() {
  const [patient, setPatient] = useState<PatientAccount | null>(null);
  const [appointments, setAppointments] = useState<Consultation[] | null>(null);

  useEffect(() => {
    getCurrentPatient().then((d) => setPatient(d.patient));
    listMyAppointments().then((d) => setAppointments(d.appointments));
  }, []);

  if (!patient || !appointments) return <PageSpinner />;

  const recent = appointments.slice(0, 5);

  return (
    <div className="flex-1 p-8 max-w-3xl mx-auto w-full">
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-2xl font-semibold"
      >
        Welcome, <span className="text-gradient">{patient.name}</span>.
      </motion.h1>
      <p className="text-slate-500 mt-1">Book appointments, track them, or get quick home-remedy guidance.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
        <Link
          href="/patient/doctors"
          className="rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 p-5 text-white"
        >
          <p className="text-sm font-semibold">Book an appointment</p>
          <p className="text-xs mt-1 opacity-90">Browse doctors and describe what's going on.</p>
        </Link>
        <Link href="/patient/remedies" className="rounded-xl bg-white border border-slate-200 p-5 hover:border-teal-300">
          <p className="text-sm font-semibold">Home remedies chat</p>
          <p className="text-xs mt-1 text-slate-500">General wellness tips for minor issues.</p>
        </Link>
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-500">Your appointments</h2>
          <Link href="/patient/appointments" className="text-xs text-teal-700 font-medium">
            View all →
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-400">No appointments yet.</p>
        ) : (
          <div className="space-y-2">
            {recent.map((a) => (
              <Link
                key={a.id}
                href={`/patient/appointments/${a.id}`}
                className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-teal-300 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">{a.doctor_name}</p>
                  <p className="text-xs text-slate-400">{a.doctor_specialty}</p>
                </div>
                {statusBadge(a)}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
