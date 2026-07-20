"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { PulseLogo } from "@/components/PulseLogo";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/Button";
import { TagInput } from "@/components/TagInput";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { BLOOD_GROUPS, GENDER_OPTIONS } from "@/lib/patient-options";
import { getCurrentDoctor, loginDoctor, registerDoctor } from "@/lib/api-client";
import { getCurrentPatient, loginPatient, registerPatient } from "@/lib/patient-api-client";

const PulseScene = dynamic(() => import("@/components/three/PulseScene"), {
  ssr: false,
  loading: () => null,
});

type Mode = "patient" | "doctor";

export default function LoginPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [mode, setMode] = useState<Mode>("patient");

  useEffect(() => {
    getCurrentDoctor()
      .then(() => router.replace("/dashboard"))
      .catch(() =>
        getCurrentPatient()
          .then(() => router.replace("/patient/dashboard"))
          .catch(() => setCheckingSession(false))
      );
  }, [router]);

  if (checkingSession) return <div className="min-h-screen bg-[#04141b]" />;

  return (
    <div className="relative min-h-screen bg-[#04141b] text-white flex flex-col overflow-hidden">
      <div className="fixed inset-0 z-0 opacity-90">
        <PulseScene variant="subtle" />
      </div>
      <div className="fixed inset-0 z-0 bg-gradient-to-b from-[#04141b]/60 via-transparent to-[#04141b] pointer-events-none" />

      <header className="relative z-10 px-6 sm:px-10 py-5">
        <Link href="/">
          <PulseLogo light />
        </Link>
      </header>

      <div className="relative z-10 flex-1 flex items-center justify-center px-4 py-10 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md"
        >
          {/* Mode segmented control */}
          <div className="flex gap-1 p-1 rounded-xl bg-white/10 backdrop-blur-md border border-white/10 mb-4">
            {(["patient", "doctor"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 relative rounded-lg py-2 text-sm font-medium transition-colors ${
                  mode === m ? "text-[#04141b]" : "text-slate-300 hover:text-white"
                }`}
              >
                {mode === m && (
                  <motion.span
                    layoutId="mode-pill"
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-teal-300 to-emerald-300"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative">{m === "patient" ? "I'm a patient" : "I'm a doctor"}</span>
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-white text-slate-900 shadow-2xl border border-white/20 overflow-hidden">
            <AnimatePresence mode="wait">
              {mode === "patient" ? (
                <motion.div
                  key="patient"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.25 }}
                >
                  <PatientPanel onDone={() => router.push("/patient/dashboard")} />
                </motion.div>
              ) : (
                <motion.div
                  key="doctor"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.25 }}
                >
                  <DoctorPanel onDone={() => router.push("/dashboard")} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="text-center text-xs text-slate-400 mt-5">
            RxPulse is a decision-support tool for licensed clinicians. Every suggestion must be
            reviewed and e-signed by a doctor.
          </p>

          <div className="text-center mt-3">
            <Link href="/admin/login" className="text-xs text-slate-500 hover:text-slate-300">
              Admin login →
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function PatientPanel({ onDone }: { onDone: () => void }) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    email: "",
    password: "",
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
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (tab === "login") await loginPatient({ email: form.email, password: form.password });
      else
        await registerPatient({
          ...form,
          bloodGroup: form.bloodGroup || undefined,
          allergies,
          currentMedications,
          latitude,
          longitude,
        });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-xl font-semibold">Patient access</h1>
      <p className="text-sm text-slate-500 mt-1">Book appointments and get home-remedy guidance.</p>

      <div className="flex gap-2 mt-5 mb-5">
        <button
          onClick={() => setTab("login")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === "login" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600"
          }`}
        >
          Sign in
        </button>
        <button
          onClick={() => setTab("register")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === "register" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600"
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="space-y-3">
        {tab === "register" && (
          <>
            <Field label="Full name">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input"
                placeholder="Jordan Lee"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date of birth">
                <input
                  required
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  className="input"
                />
              </Field>
              <Field label="Gender">
                <select
                  required
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="input"
                >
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
            <Field label="Phone" hint="Optional">
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input"
                placeholder="+1 555 0100"
              />
            </Field>
            <Field label="Location" hint="Optional — helps match you with nearby doctors">
              <LocationAutocomplete
                placeholder="Start typing your city…"
                onResolved={(place) => {
                  setForm({ ...form, country: place.country ?? "", city: place.city ?? "" });
                  setLatitude(place.latitude);
                  setLongitude(place.longitude);
                }}
              />
            </Field>
            <Field label="Blood group" hint="Optional">
              <select
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="input"
              >
                <option value="">Prefer not to say</option>
                {BLOOD_GROUPS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Known allergies" hint="Optional — press Enter after each one">
              <TagInput values={allergies} onChange={setAllergies} placeholder="e.g. Penicillin" />
            </Field>
            <Field label="Current medications" hint="Optional — press Enter after each one">
              <TagInput
                values={currentMedications}
                onChange={setCurrentMedications}
                placeholder="e.g. Metformin 500mg"
              />
            </Field>
          </>
        )}
        <Field label="Email">
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input"
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Password">
          <input
            required
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="input"
            placeholder="••••••••"
          />
        </Field>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full mt-1">
          {busy ? "Please wait…" : tab === "login" ? "Sign in" : "Create account"}
        </Button>
      </form>
    </div>
  );
}

function DoctorPanel({ onDone }: { onDone: () => void }) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    email: "",
    password: "",
    pin: "",
    name: "",
    specialty: "",
    country: "",
    city: "",
  });
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [timezone, setTimezone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (tab === "login") await loginDoctor({ email: form.email, password: form.password });
      else await registerDoctor({ ...form, latitude, longitude, timezone });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-xl font-semibold">Doctor access</h1>
      <p className="text-sm text-slate-500 mt-1">Sign in to your clinical workspace.</p>

      <div className="flex gap-2 mt-5 mb-5">
        <button
          onClick={() => setTab("login")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === "login" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600"
          }`}
        >
          Sign in
        </button>
        <button
          onClick={() => setTab("register")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            tab === "register" ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600"
          }`}
        >
          Create account
        </button>
      </div>

      <form onSubmit={submit} className="space-y-3">
        {tab === "register" && (
          <>
            <Field label="Full name">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input"
                placeholder="Dr. Aisha Rahman"
              />
            </Field>
            <Field label="Specialty">
              <input
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                className="input"
                placeholder="General Medicine"
              />
            </Field>
            <Field label="Practice location" hint="Optional — helps patients near you find you, and can be added later.">
              <LocationAutocomplete
                placeholder="Start typing your city…"
                onResolved={(place) => {
                  setForm({ ...form, country: place.country ?? "", city: place.city ?? "" });
                  setLatitude(place.latitude);
                  setLongitude(place.longitude);
                  setTimezone(place.timezone);
                }}
              />
            </Field>
          </>
        )}
        <Field label="Email">
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input"
            placeholder="you@hospital.com"
          />
        </Field>
        <Field label="Password">
          <input
            required
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="input"
            placeholder="••••••••"
          />
        </Field>
        {tab === "register" && (
          <Field label="4-digit e-sign PIN" hint="You'll re-enter this to confirm every prescription.">
            <input
              required
              maxLength={4}
              inputMode="numeric"
              value={form.pin}
              onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "") })}
              className="input"
              placeholder="1234"
            />
          </Field>
        )}

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full mt-1">
          {busy ? "Please wait…" : tab === "login" ? "Sign in" : "Create account"}
        </Button>
      </form>
    </div>
  );
}
