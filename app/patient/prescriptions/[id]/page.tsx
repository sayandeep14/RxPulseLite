"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { PrescriptionDocument } from "@/components/PrescriptionDocument";
import { ShareModal } from "@/components/ShareModal";
import { Button } from "@/components/ui/Button";
import {
  getMyPrescription,
  listMyPrescriptionShares,
  revokeMyPrescriptionShare,
  shareMyPrescription,
} from "@/lib/patient-api-client";
import type { Prescription } from "@/lib/types";

export default function PatientPrescriptionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    getMyPrescription(params.id)
      .then((d) => setPrescription(d.prescription))
      .catch((e) => setError((e as Error).message));
  }, [params.id]);

  if (error) {
    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <ErrorBanner message={error} onDismiss={() => router.push("/patient/appointments")} />
      </div>
    );
  }

  if (!prescription) return <PageSpinner />;

  return (
    <div className="flex-1 overflow-y-auto p-8 flex flex-col items-center bg-slate-100/60">
      <PrescriptionDocument prescription={prescription} />

      <div className="w-full max-w-2xl flex gap-3 mt-6 print:hidden">
        <Button variant="secondary" onClick={() => setSharing(true)}>
          Share
        </Button>
        <Button variant="secondary" onClick={() => router.push("/patient/appointments")}>
          Back to appointments
        </Button>
      </div>

      {sharing && (
        <ShareModal
          onShare={(email) => shareMyPrescription(prescription.id, email)}
          onListShares={() => listMyPrescriptionShares(prescription.id).then((d) => d.shares)}
          onRevoke={(shareId) => revokeMyPrescriptionShare(prescription.id, shareId)}
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}
