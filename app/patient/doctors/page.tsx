"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageSpinner } from "@/components/Spinner";
import { listPublicDoctors } from "@/lib/patient-api-client";
import type { PublicDoctor } from "@/lib/types";

export default function PatientDoctorsPage() {
  const [doctors, setDoctors] = useState<PublicDoctor[] | null>(null);
  const [query, setQuery] = useState("");
  const [nearMeOnly, setNearMeOnly] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => {
      listPublicDoctors({ q: query || undefined, nearMeOnly }).then((d) => setDoctors(d.doctors));
    }, 250);
    return () => clearTimeout(handle);
  }, [query, nearMeOnly]);

  return (
    <div className="flex-1 p-8 max-w-3xl mx-auto w-full">
      <h1 className="text-2xl font-semibold">Find a doctor</h1>
      <p className="text-slate-500 mt-1">
        Search by name, specialty, or location — doctors near you are shown first by default.
      </p>

      <div className="flex gap-2 mt-4">
        <input
          className="input flex-1"
          placeholder="e.g. cardiology, Dr. Rahman, Mumbai…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          onClick={() => setNearMeOnly((v) => !v)}
          className={`shrink-0 text-sm font-medium rounded-lg px-4 border transition-colors ${
            nearMeOnly ? "bg-teal-700 border-teal-700 text-white" : "bg-white border-slate-300 text-slate-600"
          }`}
        >
          Near me only
        </button>
      </div>

      {doctors === null ? (
        <PageSpinner />
      ) : doctors.length === 0 ? (
        <p className="text-sm text-slate-400 mt-8">No doctors match your search.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
          {doctors.map((d) => (
            <Link
              key={d.id}
              href={`/patient/doctors/${d.id}`}
              className="bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-300 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-sm font-semibold shrink-0">
                  {d.name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{d.name}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {d.specialty}
                    {d.designation ? ` · ${d.designation}` : ""}
                  </p>
                  {(d.city || d.country) && (
                    <p className="text-xs text-teal-700 mt-0.5">
                      📍 {[d.city, d.country].filter(Boolean).join(", ")}
                      {d.distance_km !== undefined && (
                        <span className="text-slate-400"> · {d.distance_km} km away</span>
                      )}
                    </p>
                  )}
                </div>
              </div>
              {d.bio && <p className="text-xs text-slate-500 mt-2 line-clamp-2">{d.bio}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
