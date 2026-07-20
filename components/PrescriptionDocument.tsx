"use client";

import { QRCodeSVG } from "qrcode.react";
import { PulseLogo } from "@/components/PulseLogo";
import type { Prescription } from "@/lib/types";

export function PrescriptionDocument({ prescription, baseUrl }: { prescription: Prescription; baseUrl?: string }) {
  const date = new Date(prescription.created_at);
  const hasContact = !!(prescription.patient_phone || prescription.patient_email);
  const shareUrl = baseUrl && prescription.share_token ? `${baseUrl}/rx/${prescription.share_token}` : null;

  return (
    <div className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-[0_20px_60px_-25px_rgba(15,23,42,0.25)] overflow-hidden">
      {/* watermark */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
      >
        <span className="text-[8rem] font-bold text-slate-900/[0.025] -rotate-12 whitespace-nowrap">
          RxPulse
        </span>
      </div>

      {/* top accent bar */}
      <div className="h-2 bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-500" />

      <div className="relative px-8 sm:px-10 py-8">
        {/* letterhead */}
        <div className="flex justify-between items-start pb-6 border-b border-slate-200">
          <div>
            <PulseLogo />
            <p className="text-xs text-slate-400 mt-1.5 tracking-wide">
              AI-assisted · Doctor-verified prescription
            </p>
          </div>
          <div className="text-right">
            <p className="font-semibold text-slate-800">{prescription.doctor_name}</p>
            <p className="text-teal-700 text-xs font-medium mt-0.5">{prescription.doctor_specialty}</p>
          </div>
        </div>

        {/* patient info */}
        <div className="grid grid-cols-3 gap-4 mt-6 bg-slate-50 border border-slate-100 rounded-xl px-5 py-4">
          <div>
            <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider">Patient</p>
            <p className="font-medium text-slate-800 mt-0.5">{prescription.patient_name}</p>
          </div>
          <div>
            <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider">Age / Gender</p>
            <p className="font-medium text-slate-800 mt-0.5">
              {prescription.patient_age ?? "—"} / {prescription.patient_gender ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider">Date</p>
            <p className="font-medium text-slate-800 mt-0.5">
              {date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })}
            </p>
            <p className="text-xs text-slate-400">
              {date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        </div>

        {prescription.symptoms &&
          (prescription.symptoms.presenting_complaint || prescription.symptoms.reported_details.length > 0) && (
            <div className="mt-6">
              <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Presenting symptoms
              </p>
              {prescription.symptoms.presenting_complaint && (
                <p className="text-sm text-slate-700">{prescription.symptoms.presenting_complaint}</p>
              )}
              {prescription.symptoms.reported_details.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {prescription.symptoms.reported_details.map((d, i) => (
                    <li key={i} className="text-sm text-slate-600 flex gap-2">
                      <span className="text-teal-500">•</span> {d}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

        {/* diagnosis callout */}
        <div className="mt-6 border-l-4 border-teal-500 bg-teal-50/60 rounded-r-lg pl-4 pr-4 py-3">
          <p className="text-[0.65rem] font-semibold text-teal-700 uppercase tracking-wider">Diagnosis</p>
          <p className="font-medium text-slate-800 mt-0.5">{prescription.diagnosis}</p>
        </div>

        {prescription.tests.length > 0 && (
          <div className="mt-6">
            <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Tests advised
            </p>
            <ul className="space-y-1">
              {prescription.tests.map((t, i) => (
                <li key={i} className="text-sm text-slate-700 flex gap-2">
                  <span className="text-teal-500">•</span> {t}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* medicines */}
        <div className="mt-6">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-2xl font-serif text-teal-700 leading-none">℞</span>
            <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider">Medicines</p>
          </div>
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[0.65rem] text-slate-400 uppercase tracking-wider bg-slate-50">
                  <th className="py-2.5 pl-4 pr-2 font-semibold">Medicine</th>
                  <th className="py-2.5 px-2 font-semibold">Dosage</th>
                  <th className="py-2.5 px-2 font-semibold">Frequency</th>
                  <th className="py-2.5 pr-4 pl-2 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody>
                {prescription.medicines.map((m, i) => (
                  <tr key={i} className={i % 2 === 1 ? "bg-slate-50/60" : ""}>
                    <td className="py-2.5 pl-4 pr-2 font-medium text-slate-800">
                      {m.name}
                      {m.brand_name && (
                        <p className="text-xs font-normal text-teal-700 mt-0.5">
                          Suggested brand: {m.brand_name}
                          {m.brand_manufacturer && <span className="text-slate-400"> ({m.brand_manufacturer})</span>}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600">{m.dosage}</td>
                    <td className="py-2.5 px-2 text-slate-600">{m.frequency}</td>
                    <td className="py-2.5 pr-4 pl-2 text-slate-600">{m.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {prescription.advice && (
          <div className="mt-6">
            <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider">Advice</p>
            <p className="text-sm text-slate-700 mt-1 leading-relaxed">{prescription.advice}</p>
          </div>
        )}

        {/* signature + QR */}
        <div className="mt-12 flex items-end justify-between">
          <div>
            {shareUrl && hasContact ? (
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-col items-center gap-1.5 print:no-underline"
                title="Open this prescription's verification link"
              >
                <div className="p-2 bg-white border border-slate-200 rounded-lg hover:border-teal-400 transition-colors">
                  <QRCodeSVG value={shareUrl} size={72} />
                </div>
                <p className="text-[0.6rem] text-slate-400 max-w-[100px] text-center leading-tight">
                  Scan or click to verify
                </p>
              </a>
            ) : baseUrl && prescription.share_token ? (
              // Only show this note when a baseUrl was passed at all (i.e. the doctor's own
              // view) — the guest page never passes baseUrl, since a self-referential QR/notice
              // on the copy the patient is already viewing would be confusing.
              <p className="text-[0.65rem] text-slate-400 max-w-[180px] leading-relaxed">
                No verified phone/email on file — patient QR verification isn&rsquo;t available for this
                prescription.
              </p>
            ) : null}
          </div>
          <div className="text-right">
            <p className="text-3xl italic font-serif text-slate-800">{prescription.esign_name}</p>
            <div className="border-t border-slate-300 mt-1.5 pt-1.5 min-w-[200px]">
              <p className="text-xs text-slate-500 font-medium">{prescription.doctor_name}</p>
              <p className="text-[0.65rem] text-slate-400 mt-0.5">
                Electronically signed · {date.toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        {((prescription.care_team && prescription.care_team.length > 1) ||
          (prescription.cosigns && prescription.cosigns.length > 0)) && (
          <div className="mt-8 pt-4 border-t border-slate-100">
            <p className="text-[0.65rem] font-semibold text-slate-400 uppercase tracking-wider mb-2">Care team</p>
            <div className="flex flex-wrap gap-2">
              {prescription.care_team?.map((m) => (
                <span
                  key={`${m.role}-${m.doctor_id}`}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-full px-3 py-1 text-slate-600"
                >
                  {m.name} <span className="text-slate-400">· {m.specialty}</span>
                  {m.role !== "primary" && (
                    <span className="text-teal-600 ml-1">({m.role === "referred" ? "referred" : "co-signed"})</span>
                  )}
                </span>
              ))}
            </div>
            {prescription.cosigns && prescription.cosigns.length > 0 && (
              <div className="mt-3 space-y-2">
                {prescription.cosigns.map((c) => (
                  <div key={c.id} className="text-xs text-slate-600 bg-teal-50/50 border border-teal-100 rounded-lg px-3 py-2">
                    <span className="font-medium text-teal-800">{c.doctor_name}</span> co-signed
                    {c.note ? `: "${c.note}"` : "."}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="mt-8 pt-4 border-t border-slate-100 text-[0.65rem] text-slate-400 text-center leading-relaxed">
          This prescription was drafted with AI assistance and reviewed, edited, and approved by the
          prescribing doctor before being finalized. RxPulse does not diagnose or prescribe independently.
        </p>
      </div>
    </div>
  );
}
