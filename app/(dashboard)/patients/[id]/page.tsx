"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { PatientForm } from "@/components/PatientForm";
import { Badge } from "@/components/Badge";
import { ModelPicker } from "@/components/ModelPicker";
import { MicButton } from "@/components/MicButton";
import {
  getCurrentDoctor,
  getPatient,
  listProviders,
  startConsultation,
  updatePatient,
  type ProviderInfo,
} from "@/lib/api-client";
import type { AiProvider, PatientDetail } from "@/lib/types";

export default function PatientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<PatientDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [complaint, setComplaint] = useState("");
  const [startingConsultation, setStartingConsultation] = useState(false);
  const [providers, setProviders] = useState<ProviderInfo[] | null>(null);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [chatProvider, setChatProvider] = useState<AiProvider>("anthropic");
  const [chatModel, setChatModel] = useState("");

  useEffect(() => {
    load();
    getCurrentDoctor().then((d) => {
      setChatProvider(d.doctor.preferred_provider);
      setChatModel(d.doctor.preferred_model);
    });
    listProviders().then((d) => setProviders(d.providers));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  function load() {
    getPatient(params.id)
      .then(setDetail)
      .catch((e) => setError((e as Error).message));
  }

  if (!detail && error) {
    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      </div>
    );
  }

  if (!detail) return <PageSpinner />;

  const { patient, consultations, prescriptions } = detail;
  const openConsultation = consultations.find((c) => c.status !== "completed");

  return (
    <div className="flex-1 overflow-y-auto p-8 max-w-3xl mx-auto w-full">
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {!editing ? (
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="text-xl font-semibold">{patient.name}</h1>
            <p className="text-sm text-slate-400">
              {patient.age ? `${patient.age} years` : "Age unknown"} · {patient.gender ?? "—"}
            </p>
          </div>
          <button onClick={() => setEditing(true)} className="text-sm text-teal-700 font-medium">
            Edit details
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-3">Edit patient details</h2>
          <PatientForm
            submitLabel="Save"
            busy={savingEdit}
            initialValues={{
              name: patient.name,
              age: patient.age ? String(patient.age) : "",
              gender: patient.gender ?? "",
              notes: patient.notes ?? "",
              phone: patient.phone ?? "",
              email: patient.email ?? "",
            }}
            onCancel={() => setEditing(false)}
            onSubmit={async (values) => {
              setSavingEdit(true);
              try {
                await updatePatient(patient.id, values);
                setEditing(false);
                load();
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setSavingEdit(false);
              }
            }}
          />
        </div>
      )}

      {!editing && patient.notes && (
        <p className="mt-3 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
          {patient.notes}
        </p>
      )}

      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5">
        {openConsultation ? (
          <button
            onClick={() => router.push(`/consultations/${openConsultation.id}`)}
            className="w-full text-sm font-medium bg-amber-100 text-amber-800 rounded-lg py-2.5"
          >
            Resume in-progress consultation →
          </button>
        ) : (
          <>
            <h2 className="text-sm font-semibold mb-2">Start a new consultation</h2>
            <div className="flex items-start gap-2">
              <textarea
                className="input flex-1"
                rows={3}
                placeholder="Presenting complaint, e.g. 'Fever for 3 days with sore throat and body ache'"
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
              />
              <MicButton
                onTranscript={(t) => setComplaint((prev) => (prev ? `${prev} ${t}` : t))}
              />
            </div>

            <button
              type="button"
              onClick={() => setShowModelPicker((v) => !v)}
              className="block mt-2 text-xs text-slate-500 hover:text-teal-700"
            >
              {showModelPicker ? "Hide model choice" : "Use a different AI model for this chat"}
            </button>
            {showModelPicker && providers && (
              <div className="mt-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
                <ModelPicker
                  compact
                  providers={providers}
                  provider={chatProvider}
                  model={chatModel}
                  onChange={(p, m) => {
                    setChatProvider(p);
                    setChatModel(m);
                  }}
                />
              </div>
            )}

            <button
              disabled={startingConsultation || !complaint.trim()}
              onClick={async () => {
                setStartingConsultation(true);
                setError(null);
                try {
                  const d = await startConsultation(patient.id, complaint, {
                    provider: chatProvider,
                    model: chatModel,
                  });
                  router.push(`/consultations/${d.consultation.id}`);
                } catch (err) {
                  setError((err as Error).message);
                  setStartingConsultation(false);
                }
              }}
              className="block mt-4 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-4 py-2"
            >
              {startingConsultation ? "Starting…" : "Begin AI intake →"}
            </button>
          </>
        )}
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-semibold text-slate-500 mb-3">Consultation history</h2>
        {consultations.length === 0 && <p className="text-sm text-slate-400">No consultations yet.</p>}
        <div className="space-y-2">
          {consultations.map((c) => (
            <button
              key={c.id}
              onClick={() => router.push(`/consultations/${c.id}`)}
              className="w-full text-left flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-teal-300"
            >
              <div>
                <p className="text-sm font-medium">
                  {c.messages[0]?.content.replace(/^Presenting complaint: /, "") || "Consultation"}
                </p>
                <p className="text-xs text-slate-400">{new Date(c.created_at).toLocaleString()}</p>
              </div>
              <Badge tone={c.status === "completed" ? "teal" : c.status === "ready_for_review" ? "green" : "amber"}>
                {c.status === "completed" ? "Completed" : c.status === "ready_for_review" ? "Ready for review" : "In progress"}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-semibold text-slate-500 mb-3">Past prescriptions</h2>
        {prescriptions.length === 0 && <p className="text-sm text-slate-400">None yet.</p>}
        <div className="space-y-2">
          {prescriptions.map((rx) => (
            <button
              key={rx.id}
              onClick={() => router.push(`/prescriptions/${rx.id}`)}
              className="w-full text-left flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-teal-300"
            >
              <div>
                <p className="text-sm font-medium">{rx.diagnosis}</p>
                <p className="text-xs text-slate-400">{new Date(rx.created_at).toLocaleString()}</p>
              </div>
              <span className="text-teal-700 text-sm">View →</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
