"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PatientForm } from "@/components/PatientForm";
import { ErrorBanner } from "@/components/ErrorBanner";
import { createPatient } from "@/lib/api-client";

export default function NewPatientPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex-1 p-8 max-w-xl mx-auto w-full">
      <Link href="/dashboard" className="text-sm text-slate-400 hover:text-slate-600">
        ← back to dashboard
      </Link>
      <h1 className="text-xl font-semibold mt-3">Add a new patient</h1>
      <p className="text-sm text-slate-500 mt-1">
        Just the basics for now — you can add more detail once a consultation is underway.
      </p>

      {error && <div className="mt-4"><ErrorBanner message={error} onDismiss={() => setError(null)} /></div>}

      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6">
        <PatientForm
          submitLabel="Add patient"
          busy={busy}
          onCancel={() => router.push("/dashboard")}
          onSubmit={async (values) => {
            setBusy(true);
            setError(null);
            try {
              const d = await createPatient(values);
              router.push(`/patients/${d.patient.id}`);
            } catch (err) {
              setError((err as Error).message);
              setBusy(false);
            }
          }}
        />
      </div>
    </div>
  );
}
