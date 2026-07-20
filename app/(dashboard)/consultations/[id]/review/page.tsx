"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { AssessmentReviewForm, type ReviewFormValues } from "@/components/AssessmentReviewForm";
import { ESignPanel } from "@/components/ESignPanel";
import { CosignPanel } from "@/components/CosignPanel";
import {
  cosignConsultation,
  getConsultation,
  getCurrentDoctor,
  getPrescription,
  saveAssessmentDraft,
  signConsultation,
} from "@/lib/api-client";
import type { Assessment, ChatMessage, Consultation, Prescription } from "@/lib/types";

function extractAssessment(consultation: Consultation): Assessment | null {
  if (consultation.assessment) return consultation.assessment;
  const messages = consultation.messages as ChatMessage[];
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (m.role !== "assistant") continue;
    try {
      const parsed = JSON.parse(m.content);
      if (parsed.ready && parsed.assessment) return parsed.assessment as Assessment;
    } catch {
      /* ignore */
    }
  }
  return null;
}

function StepIndicator({ step }: { step: 1 | 2 }) {
  const steps = ["Review & edit", "E-sign"];
  return (
    <div className="flex items-center gap-2 mb-5">
      {steps.map((label, i) => {
        const n = (i + 1) as 1 | 2;
        const active = n === step;
        const done = n < step;
        return (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center text-[0.65rem] font-semibold transition-colors ${
                done
                  ? "bg-teal-600 text-white"
                  : active
                  ? "bg-teal-600 text-white"
                  : "bg-slate-200 text-slate-500"
              }`}
            >
              {done ? "✓" : n}
            </div>
            <span className={`text-xs font-medium ${active ? "text-teal-700" : "text-slate-400"}`}>{label}</span>
            {i < steps.length - 1 && <div className="w-8 h-px bg-slate-200 ml-1" />}
          </div>
        );
      })}
    </div>
  );
}

export default function ReviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [showSign, setShowSign] = useState(false);
  const [reviewValues, setReviewValues] = useState<ReviewFormValues | null>(null);
  const [currentDoctorId, setCurrentDoctorId] = useState<number | null>(null);
  const [existingPrescription, setExistingPrescription] = useState<Prescription | null | undefined>(undefined);

  useEffect(() => {
    getConsultation(params.id)
      .then((d) => {
        setConsultation(d.consultation);
        if (d.consultation.status === "in_progress") {
          router.replace(`/consultations/${d.consultation.id}`);
        }
        if (d.consultation.status === "completed") {
          if (d.consultation.prescription_id) {
            Promise.all([getCurrentDoctor(), getPrescription(d.consultation.prescription_id)]).then(
              ([doc, pr]) => {
                setCurrentDoctorId(doc.doctor.id);
                setExistingPrescription(pr.prescription);
              }
            );
          } else {
            // Completed with no matching prescription row (data inconsistency) — resolve the
            // "not fetched yet" state to null rather than spinning forever.
            setExistingPrescription(null);
          }
        }
      })
      .catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  if (!consultation && error) {
    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      </div>
    );
  }

  if (!consultation) return <PageSpinner />;

  if (consultation.status === "completed") {
    if (existingPrescription === undefined) return <PageSpinner />;

    const alreadySigned = existingPrescription?.doctor_id === currentDoctorId;
    const alreadyCosigned = existingPrescription?.cosigns?.some((c) => c.doctor_id === currentDoctorId);

    if (existingPrescription && !alreadySigned && !alreadyCosigned) {
      return (
        <div className="flex-1 overflow-y-auto p-8 max-w-3xl mx-auto w-full">
          <Link
            href={`/consultations/${consultation.id}`}
            className="text-sm text-slate-400 hover:text-slate-600 mb-4 inline-block"
          >
            ← back to conversation
          </Link>
          {error && (
            <div className="mb-4">
              <ErrorBanner message={error} onDismiss={() => setError(null)} />
            </div>
          )}
          <CosignPanel
            prescription={existingPrescription}
            busy={busy}
            onSign={async (esignName, pin, note) => {
              setBusy(true);
              setError(null);
              try {
                const d = await cosignConsultation(consultation.id, { esignName, pin, cosignNote: note });
                router.push(`/prescriptions/${d.prescription.id}`);
              } catch (err) {
                setError((err as Error).message);
                setBusy(false);
              }
            }}
          />
        </div>
      );
    }

    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <p className="text-sm text-slate-500">
          {alreadyCosigned
            ? "You've already co-signed this prescription."
            : "This consultation has already been signed and finalized."}{" "}
          {existingPrescription ? (
            <Link href={`/prescriptions/${existingPrescription.id}`} className="text-teal-700 font-medium">
              View prescription →
            </Link>
          ) : (
            <Link href={`/patients/${consultation.patient_id}`} className="text-teal-700 font-medium">
              View patient →
            </Link>
          )}
        </p>
      </div>
    );
  }

  const assessment = extractAssessment(consultation);
  if (!assessment) {
    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <ErrorBanner
          message="No AI assessment found for this consultation yet."
          onDismiss={() => router.push(`/consultations/${consultation.id}`)}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-8 max-w-3xl mx-auto w-full">
      <Link
        href={`/consultations/${consultation.id}`}
        className="text-sm text-slate-400 hover:text-slate-600 mb-4 inline-block"
      >
        ← back to conversation
      </Link>

      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <h1 className="text-xl font-semibold">Review AI assessment — {consultation.patient_name}</h1>
        <p className="text-sm text-slate-500 mt-1">
          Edit anything before signing. Nothing is saved as a prescription until you e-sign below.
        </p>
      </motion.div>

      <div className="mt-5">
        <StepIndicator step={showSign ? 2 : 1} />
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {!showSign ? (
        <AssessmentReviewForm
          assessment={assessment}
          busy={busy}
          savingDraft={savingDraft}
          onSaveDraft={async (values) => {
            setSavingDraft(true);
            setError(null);
            try {
              await saveAssessmentDraft(consultation.id, {
                ...assessment,
                most_likely_diagnosis: values.diagnosis,
                suggested_medicines: values.medicines,
                recommended_tests: values.tests,
                advice: values.advice,
              });
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setSavingDraft(false);
            }
          }}
          onProceed={(values) => {
            setReviewValues(values);
            setShowSign(true);
          }}
        />
      ) : (
        reviewValues && (
          <ESignPanel
            values={reviewValues}
            busy={busy}
            onBack={() => setShowSign(false)}
            onSign={async (esignName, pin) => {
              setBusy(true);
              setError(null);
              try {
                const d = await signConsultation(consultation.id, { ...reviewValues, esignName, pin });
                router.push(`/prescriptions/${d.prescription.id}`);
              } catch (err) {
                setError((err as Error).message);
                setBusy(false);
              }
            }}
          />
        )
      )}
    </div>
  );
}
