"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { ConsultationChat } from "@/components/ConsultationChat";
import { getConsultation, sendConsultationAnswer } from "@/lib/api-client";
import type { Consultation } from "@/lib/types";

export default function ConsultationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getConsultation(params.id)
      .then((d) => setConsultation(d.consultation))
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

  return (
    <div className="flex-1 flex flex-col">
      <div className="px-8 pt-4">
        <Link href={`/patients/${consultation.patient_id}`} className="text-sm text-slate-400 hover:text-slate-600">
          ← back to {consultation.patient_name ?? "patient"}
        </Link>
      </div>
      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}
      <ConsultationChat
        consultation={consultation}
        busy={busy}
        onSend={async (answer) => {
          setBusy(true);
          setError(null);
          try {
            const d = await sendConsultationAnswer(consultation.id, answer);
            setConsultation(d.consultation);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
        onProceedToReview={() => router.push(`/consultations/${consultation.id}/review`)}
      />
    </div>
  );
}
