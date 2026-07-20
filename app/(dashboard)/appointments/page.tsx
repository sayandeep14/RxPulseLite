"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Badge } from "@/components/Badge";
import { listAppointments, respondToAppointment } from "@/lib/api-client";
import type { Consultation } from "@/lib/types";

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Consultation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    load();
  }, []);

  function load() {
    listAppointments()
      .then((d) => setAppointments(d.appointments))
      .catch((e) => setError((e as Error).message));
  }

  async function respond(id: number, action: "accept" | "decline") {
    setBusyId(id);
    setError(null);
    try {
      await respondToAppointment(id, action);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  if (!appointments) return <PageSpinner />;

  const pending = appointments.filter((a) => a.appointment_status === "pending");
  const accepted = appointments.filter((a) => a.appointment_status === "accepted");
  const declined = appointments.filter((a) => a.appointment_status === "declined");

  return (
    <div className="flex-1 p-8 max-w-3xl mx-auto w-full">
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-2xl font-semibold"
      >
        Appointment requests
      </motion.h1>
      <p className="text-slate-500 mt-1">Patients who booked directly through RxPulse.</p>

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {appointments.length === 0 && (
        <p className="text-sm text-slate-400 mt-8">No appointment requests yet.</p>
      )}

      {pending.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Awaiting your response</h2>
          <div className="space-y-3">
            {pending.map((a) => (
              <div key={a.id} className="bg-white border border-amber-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{a.patient_name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {a.preferred_time ? `Preferred time: ${a.preferred_time}` : "No preferred time given"}
                    </p>
                  </div>
                  <Badge tone="amber">Pending</Badge>
                </div>
                <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                  {a.messages[0]?.content.replace(/^Presenting complaint: /, "")}
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    disabled={busyId === a.id}
                    onClick={() => respond(a.id, "accept")}
                    className="text-sm font-medium bg-teal-700 hover:bg-teal-800 text-white rounded-lg px-4 py-1.5 disabled:opacity-50"
                  >
                    Accept
                  </button>
                  <button
                    disabled={busyId === a.id}
                    onClick={() => respond(a.id, "decline")}
                    className="text-sm font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg px-4 py-1.5 disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {accepted.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Accepted</h2>
          <div className="space-y-2">
            {accepted.map((a) => (
              <Link
                key={a.id}
                href={`/consultations/${a.id}`}
                className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-teal-300 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">{a.patient_name}</p>
                  <p className="text-xs text-slate-400">
                    {a.status === "completed"
                      ? "Completed"
                      : a.status === "ready_for_review"
                      ? "AI assessment ready"
                      : "AI gathering history"}
                  </p>
                </div>
                <span className="text-teal-700 text-sm">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {declined.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Declined</h2>
          <div className="space-y-2">
            {declined.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between bg-white border border-slate-100 rounded-lg px-4 py-3 opacity-60"
              >
                <p className="text-sm font-medium">{a.patient_name}</p>
                <Badge>Declined</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
