"use client";

import { useEffect, useState } from "react";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/Button";
import { PageSpinner } from "@/components/Spinner";
import { TagInput } from "@/components/TagInput";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { getCurrentPatient, updatePatientProfile } from "@/lib/patient-api-client";
import { BLOOD_GROUPS, GENDER_OPTIONS } from "@/lib/patient-options";
import type { PatientAccount } from "@/lib/types";

export default function PatientSettingsPage() {
  const [patient, setPatient] = useState<PatientAccount | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    country: "",
    city: "",
  });
  const [allergies, setAllergies] = useState<string[]>([]);
  const [currentMedications, setCurrentMedications] = useState<string[]>([]);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCurrentPatient().then((d) => {
      setPatient(d.patient);
      setForm({
        name: d.patient.name,
        phone: d.patient.phone ?? "",
        dateOfBirth: d.patient.date_of_birth?.slice(0, 10) ?? "",
        gender: d.patient.gender ?? "",
        bloodGroup: d.patient.blood_group ?? "",
        country: d.patient.country ?? "",
        city: d.patient.city ?? "",
      });
      setAllergies(d.patient.allergies ?? []);
      setCurrentMedications(d.patient.current_medications ?? []);
      setLatitude(d.patient.latitude);
      setLongitude(d.patient.longitude);
    });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const d = await updatePatientProfile({
        name: form.name,
        phone: form.phone || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        gender: form.gender || undefined,
        bloodGroup: form.bloodGroup || undefined,
        allergies,
        currentMedications,
        country: form.country || undefined,
        city: form.city || undefined,
        latitude,
        longitude,
      });
      setPatient(d.patient);
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!patient) return <PageSpinner />;

  return (
    <div className="flex-1 p-8 max-w-lg mx-auto w-full">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p className="text-slate-500 mt-1">
        Keep this up to date — your doctor's AI assistant uses it during every consultation.
      </p>

      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl p-6 mt-6 space-y-3">
        <Field label="Email">
          <input className="input" value={patient.email} disabled />
        </Field>
        <Field label="Full name">
          <input
            required
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </Field>
        <Field label="Phone">
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date of birth">
            <input
              type="date"
              max={new Date().toISOString().slice(0, 10)}
              className="input"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
            />
          </Field>
          <Field label="Gender">
            <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="" disabled>
                Select…
              </option>
              {GENDER_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Location" hint="Used to show you nearby doctors first">
          <LocationAutocomplete
            initialValue={[form.city, form.country].filter(Boolean).join(", ")}
            placeholder="Start typing your city…"
            onResolved={(place) => {
              setForm({ ...form, country: place.country ?? "", city: place.city ?? "" });
              setLatitude(place.latitude);
              setLongitude(place.longitude);
            }}
          />
        </Field>
        <Field label="Blood group">
          <select
            className="input"
            value={form.bloodGroup}
            onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
          >
            <option value="">Prefer not to say</option>
            {BLOOD_GROUPS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Known allergies" hint="Press Enter after each one">
          <TagInput values={allergies} onChange={setAllergies} placeholder="e.g. Penicillin" />
        </Field>
        <Field label="Current medications" hint="Press Enter after each one">
          <TagInput values={currentMedications} onChange={setCurrentMedications} placeholder="e.g. Metformin 500mg" />
        </Field>

        {error && <p className="text-sm text-rose-600">{error}</p>}
        {saved && <p className="text-sm text-teal-700">Saved.</p>}

        <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full">
          {busy ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
