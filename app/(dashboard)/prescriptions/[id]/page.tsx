"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { PrescriptionDocument } from "@/components/PrescriptionDocument";
import { ShareModal } from "@/components/ShareModal";
import { Button } from "@/components/ui/Button";
import { getPrescription, listPrescriptionShares, revokePrescriptionShare, sharePrescription } from "@/lib/api-client";
import type { Prescription } from "@/lib/types";

export default function PrescriptionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    getPrescription(params.id)
      .then((d) => setPrescription(d.prescription))
      .catch((e) => setError((e as Error).message));
  }, [params.id]);

  if (error) {
    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <ErrorBanner message={error} onDismiss={() => router.push("/dashboard")} />
      </div>
    );
  }

  if (!prescription) return <PageSpinner />;

  return (
    <div className="flex-1 overflow-y-auto p-8 flex flex-col items-center bg-slate-100/60">
      <PrescriptionDocument prescription={prescription} baseUrl={typeof window !== "undefined" ? window.location.origin : undefined} />

      <div className="w-full max-w-2xl flex gap-3 mt-6 print:hidden">
        <Button
          variant="glow"
          className="flex-1"
          onClick={() => {
            window.location.href = `/api/prescriptions/${prescription.id}/pdf`;
          }}
        >
          Download PDF
        </Button>
        <Button variant="secondary" onClick={() => setSharing(true)}>
          Share
        </Button>
        <Button variant="secondary" onClick={() => router.push(`/patients/${prescription.patient_id}`)}>
          Back to patient
        </Button>
      </div>

      {sharing && (
        <ShareModal
          onShare={(email) => sharePrescription(prescription.id, email)}
          onListShares={() => listPrescriptionShares(prescription.id).then((d) => d.shares)}
          onRevoke={(shareId) => revokePrescriptionShare(prescription.id, shareId)}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}
