"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Badge } from "@/components/Badge";
import { AnswerComposer } from "@/components/AnswerComposer";
import { getMyAppointment, sendAppointmentAnswer } from "@/lib/patient-api-client";
import type { AiTurn, Consultation } from "@/lib/types";

export default function PatientAppointmentDetailPage() {
  const params = useParams<{ id: string }>();
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getMyAppointment(params.id)
      .then((d) => setConsultation(d.consultation))
      .catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [consultation?.messages]);

  async function send(answer: string) {
    if (!consultation) return;
    setBusy(true);
    setError(null);
    try {
      const d = await sendAppointmentAnswer(consultation.id, answer);
      setConsultation(d.consultation);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!consultation && error) {
    return (
      <div className="flex-1 p-8 max-w-2xl mx-auto w-full">
        <ErrorBanner message={error} onDismiss={() => setError(null)} />
      </div>
    );
  }
  if (!consultation) return <PageSpinner />;

  let latestAiTurn: AiTurn | null = null;
  const lastMessage = consultation.messages[consultation.messages.length - 1];
  if (lastMessage?.role === "assistant") {
    try {
      const parsed = JSON.parse(lastMessage.content) as AiTurn;
      if (!parsed.ready) latestAiTurn = parsed;
    } catch {
      /* ignore */
    }
  }

  const canAnswer = consultation.status === "in_progress" && consultation.appointment_status === "pending";

  return (
    <div className="flex-1 flex flex-col">
      <div className="border-b border-slate-200 px-8 py-4 flex items-center justify-between bg-white">
        <div>
          <Link href="/patient/appointments" className="text-xs text-slate-400 hover:text-slate-600">
            ← all appointments
          </Link>
          <h1 className="text-sm font-semibold mt-0.5">
            {consultation.doctor_name} <span className="text-slate-400 font-normal">· {consultation.doctor_specialty}</span>
          </h1>
        </div>
        {consultation.appointment_status === "pending" && <Badge tone="amber">Awaiting doctor</Badge>}
        {consultation.appointment_status === "declined" && <Badge>Declined</Badge>}
        {consultation.appointment_status === "accepted" && consultation.status === "ready_for_review" && (
          <Badge tone="green">With doctor</Badge>
        )}
        {consultation.status === "completed" && <Badge tone="teal">Completed</Badge>}
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4 max-w-2xl mx-auto w-full">
        {consultation.appointment_status === "declined" && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-600">
            This doctor declined the request. Try booking with another doctor.
          </div>
        )}
        {consultation.messages.map((m, i) => {
          if (m.role === "user") {
            return (
              <div key={i} className="flex justify-end">
                <div className="bg-teal-700 text-white rounded-2xl rounded-br-sm px-4 py-2 max-w-md text-sm">
                  {m.content.replace(/^Presenting complaint: /, "")}
                </div>
              </div>
            );
          }
          let parsed: AiTurn | null = null;
          try {
            parsed = JSON.parse(m.content);
          } catch {
            /* ignore */
          }
          if (!parsed) return null;
          if (parsed.ready) {
            return (
              <div key={i} className="flex justify-start">
                <div className="bg-white border border-emerald-200 rounded-2xl rounded-bl-sm px-4 py-3 max-w-md text-sm shadow-sm">
                  <p className="font-medium text-emerald-700">
                    Thanks — {consultation.doctor_name} will review this and follow up with you.
                  </p>
                </div>
              </div>
            );
          }
          return (
            <div key={i} className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 max-w-md text-sm shadow-sm">
                <p>{parsed.question}</p>
                {parsed.question_type === "single_choice" && parsed.options && (
                  <p className="text-xs text-slate-400 mt-1.5">Pick one: {parsed.options.join(" · ")}</p>
                )}
                {parsed.question_type === "multi_choice" && parsed.options && (
                  <p className="text-xs text-slate-400 mt-1.5">Pick any: {parsed.options.join(" · ")}</p>
                )}
                {parsed.question_type === "scale" && (
                  <p className="text-xs text-slate-400 mt-1.5">
                    Rate {parsed.scale_min ?? 1}–{parsed.scale_max ?? 10}
                    {parsed.scale_min_label ? ` (${parsed.scale_min_label} → ${parsed.scale_max_label})` : ""}
                  </p>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-200 bg-white px-8 py-4">
        {consultation.status === "completed" ? (
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3 bg-teal-50 border border-teal-200 rounded-lg px-4 py-3">
            <p className="text-sm text-teal-800">This consultation is complete.</p>
            {consultation.prescription_id && (
              <Link
                href={`/patient/prescriptions/${consultation.prescription_id}`}
                className="text-sm font-medium text-teal-700 whitespace-nowrap"
              >
                View prescription →
              </Link>
            )}
          </div>
        ) : canAnswer ? (
          <AnswerComposer key={consultation.messages.length} aiTurn={latestAiTurn} busy={busy} onSend={send} />
        ) : (
          <p className="max-w-2xl mx-auto text-center text-xs text-slate-400">
            {consultation.appointment_status === "declined"
              ? "This request was declined."
              : "Your intake is complete — your doctor is reviewing it."}
          </p>
        )}
      </div>
    </div>
  );
}
