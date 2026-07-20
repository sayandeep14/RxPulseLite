"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { listPatients } from "@/lib/api-client";
import type { Patient } from "@/lib/types";

export function PatientSidebar() {
  const pathname = usePathname();
  const params = useParams<{ id?: string }>();
  const [patients, setPatients] = useState<Patient[] | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    listPatients()
      .then((d) => setPatients(d.patients))
      .catch(() => setPatients([]));
    // refresh whenever we land on a different patients/* route, e.g. after creating one
  }, [pathname]);

  const activePatientId = pathname.startsWith("/patients/") ? params?.id : undefined;

  const filtered = (patients ?? []).filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <aside className="w-72 shrink-0 border-r border-slate-200 bg-white flex flex-col h-[calc(100vh-4rem)] sticky top-16">
      <div className="p-3 border-b border-slate-200">
        <input
          className="input"
          placeholder="Search patients…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {patients === null && <p className="text-sm text-slate-400 p-4">Loading patients…</p>}
        {patients !== null && patients.length === 0 && (
          <div className="p-4">
            <p className="text-sm text-slate-400">No patients yet.</p>
            <Link href="/patients/new" className="text-sm text-teal-700 font-medium mt-1 inline-block">
              + Add your first patient
            </Link>
          </div>
        )}
        {patients !== null && patients.length > 0 && filtered.length === 0 && (
          <p className="text-sm text-slate-400 p-4">No patients match &ldquo;{query}&rdquo;.</p>
        )}
        {filtered.map((p) => (
          <Link
            key={p.id}
            href={`/patients/${p.id}`}
            className={`block px-4 py-3 border-b border-slate-100 hover:bg-slate-50 ${
              String(activePatientId) === String(p.id) ? "bg-teal-50" : ""
            }`}
          >
            <p className="text-sm font-medium">{p.name}</p>
            <p className="text-xs text-slate-400">
              {p.age ? `${p.age}y` : ""} {p.gender ?? ""} · {p.consultation_count ?? 0} visit
              {p.consultation_count === 1 ? "" : "s"}
            </p>
          </Link>
        ))}
      </div>

      <div className="p-3 border-t border-slate-200">
        <Link
          href="/patients/new"
          className="w-full block text-center text-sm font-medium bg-teal-700 hover:bg-teal-800 text-white rounded-lg py-2"
        >
          + New patient
        </Link>
      </div>
    </aside>
  );
}
