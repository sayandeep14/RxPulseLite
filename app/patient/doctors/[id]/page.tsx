"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/Button";
import { getPublicDoctor, bookAppointment } from "@/lib/patient-api-client";
import type { PublicDoctor } from "@/lib/types";

export default function PatientDoctorDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [doctor, setDoctor] = useState<PublicDoctor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [complaint, setComplaint] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getPublicDoctor(params.id)
      .then((d) => setDoctor(d.doctor))
      .catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!complaint.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const d = await bookAppointment({ doctorId: params.id, preferredTime: preferredTime.trim() || undefined, initialComplaint: complaint.trim() });
      router.push(`/patient/appointments/${d.consultation.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (!doctor && error) {
    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      </div>
    );
  }
  if (!doctor) return <PageSpinner />;

  return (
    <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
      <Link href="/patient/doctors" className="text-sm text-slate-400 hover:text-slate-600">
        ← back to directory
      </Link>

      <div className="bg-white border border-slate-200 rounded-xl p-6 mt-4">
        <div className="flex items-center gap-4">
          <span className="w-14 h-14 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xl font-semibold shrink-0">
            {doctor.name.trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="text-lg font-semibold">{doctor.name}</h1>
            <p className="text-sm text-slate-500">
              {doctor.specialty}
              {doctor.designation ? ` · ${doctor.designation}` : ""}
            </p>
            {(doctor.city || doctor.country) && (
              <p className="text-xs text-teal-700 mt-0.5">
                📍 {[doctor.city, doctor.country].filter(Boolean).join(", ")}
                {doctor.timezone && <span className="text-slate-400"> · {doctor.timezone}</span>}
              </p>
            )}
          </div>
        </div>

        {doctor.bio && <p className="text-sm text-slate-600 mt-4">{doctor.bio}</p>}

        {doctor.skills?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {doctor.skills.map((s) => (
              <span key={s} className="text-xs bg-teal-50 text-teal-700 rounded-full px-2.5 py-1">
                {s}
              </span>
            ))}
          </div>
        )}

        {doctor.clinic_address && <p className="text-xs text-slate-400 mt-3">📍 {doctor.clinic_address}</p>}

        {(doctor.education?.length ?? 0) > 0 && (
          <div className="mt-5">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Education</h2>
            <ul className="mt-2 space-y-1">
              {doctor.education!.map((e) => (
                <li key={e.id} className="text-sm text-slate-600">
                  {e.degree}, {e.institution}
                  {e.end_year ? ` (${e.end_year})` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(doctor.experience?.length ?? 0) > 0 && (
          <div className="mt-5">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Experience</h2>
            <ul className="mt-2 space-y-1">
              {doctor.experience!.map((e) => (
                <li key={e.id} className="text-sm text-slate-600">
                  {e.role}, {e.organization}
                  {e.is_current ? " (current)" : e.end_date ? ` (until ${e.end_date})` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl p-6 mt-4 space-y-3">
        <h2 className="text-sm font-semibold">Request an appointment</h2>
        <Field label="What's going on?" hint="Describe your problem — the AI will ask a few follow-up questions before your doctor reviews it.">
          <textarea
            required
            rows={3}
            className="input"
            placeholder="e.g. I've had a sore throat and mild fever for 2 days…"
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
          />
        </Field>
        <Field label="Preferred time" hint="Optional — your doctor will confirm or suggest another time.">
          <input
            className="input"
            placeholder="e.g. Tomorrow afternoon, or Fri 10am"
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value)}
          />
        </Field>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full">
          {busy ? "Sending…" : "Request appointment"}
        </Button>
      </form>
    </div>
  );
}
