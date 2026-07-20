"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { PageSpinner } from "@/components/Spinner";
import { getCurrentDoctor, listPatients } from "@/lib/api-client";
import type { Doctor, Patient } from "@/lib/types";

export default function DashboardHomePage() {
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [patients, setPatients] = useState<Patient[] | null>(null);

  useEffect(() => {
    getCurrentDoctor().then((d) => setDoctor(d.doctor));
    listPatients().then((d) => setPatients(d.patients));
  }, []);

  if (!doctor || !patients) return <PageSpinner />;

  const totalVisits = patients.reduce((sum, p) => sum + (p.consultation_count ?? 0), 0);
  const recent = patients.slice(0, 6);

  const stats = [
    { label: "Patients", value: patients.length },
    { label: "Total visits", value: totalVisits },
  ];

  return (
    <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-2xl font-semibold"
      >
        Welcome back, <span className="text-gradient">{doctor.name}</span>.
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="text-slate-500 mt-1"
      >
        {patients.length === 0
          ? "Add your first patient to start a consultation."
          : "Here's a quick overview of your practice."}
      </motion.p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.4 }}
            className="bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-300 transition-colors"
          >
            <p className="text-xs text-slate-400">{s.label}</p>
            <p className="text-2xl font-semibold mt-1">{s.value}</p>
          </motion.div>
        ))}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.31, duration: 0.4 }}
          className="rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 p-4 flex items-center justify-center"
        >
          <Link href="/patients/new" className="text-sm font-semibold text-white">
            + New patient
          </Link>
        </motion.div>
      </div>

      {recent.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Recent patients</h2>
          <div className="space-y-2">
            {recent.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.05, duration: 0.35 }}
              >
                <Link
                  href={`/patients/${p.id}`}
                  className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-teal-300 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-slate-400">
                      {p.age ? `${p.age}y` : ""} {p.gender ?? ""} · {p.consultation_count ?? 0} visit
                      {p.consultation_count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="text-teal-700 text-sm">Open →</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
