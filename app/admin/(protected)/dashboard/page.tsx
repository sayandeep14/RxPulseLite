"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageSpinner } from "@/components/Spinner";
import { getAdminStats, type AdminStats } from "@/lib/admin-api-client";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    getAdminStats().then((d) => setStats(d.stats));
  }, []);

  if (!stats) return <PageSpinner />;

  const cards = [
    { label: "Doctors", value: stats.doctors, sub: `${stats.activeDoctors} active`, href: "/admin/doctors" },
    { label: "Patients", value: stats.patients, sub: `${stats.activePatients} active`, href: "/admin/patients" },
    { label: "Consultations", value: stats.consultations, sub: "all time", href: "/admin/consultations" },
    { label: "Prescriptions", value: stats.prescriptions, sub: "all time", href: "/admin/prescriptions" },
  ];

  return (
    <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
      <h1 className="text-2xl font-semibold text-slate-800">System overview</h1>
      <p className="text-slate-500 mt-1">
        View-only across consultations and prescriptions. You can add, deactivate, or remove doctor and patient
        accounts.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 transition-colors"
          >
            <p className="text-xs text-slate-400">{c.label}</p>
            <p className="text-2xl font-semibold mt-1 text-slate-800">{c.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{c.sub}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
