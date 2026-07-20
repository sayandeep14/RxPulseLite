"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/Badge";
import { AnswerComposer } from "@/components/AnswerComposer";
import { ReferCaseModal } from "@/components/ReferCaseModal";
import { MicButton } from "@/components/MicButton";
import { SpeakButton } from "@/components/SpeakButton";
import { modelLabel } from "@/lib/ai-models";
import type { AiTurn, Consultation } from "@/lib/types";

function assessmentSynopsis(a: AiTurn["assessment"]): string {
  if (!a) return "";
  const dx = a.most_likely_diagnosis || a.summary || "See details below";
  return a.confidence ? `${dx} (${a.confidence} confidence)` : dx;
}

export function ConsultationChat({
  consultation,
  busy,
  onSend,
  onProceedToReview,
}: {
  consultation: Consultation;
  busy: boolean;
  onSend: (answer: string) => void;
  onProceedToReview: () => void;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [modifying, setModifying] = useState<"modify" | "check" | null>(null);
  const [modifyText, setModifyText] = useState("");
  const [referring, setReferring] = useState(false);
  const isReferred = consultation.viewer_role === "referred";
  // A referred doctor should still be able to weigh in (Proceed/Modify/Check) even after the
  // case was already signed by the primary doctor — the prescription row is a separate,
  // immutable record, so reopening the AI conversation here doesn't touch it.
  const canInteract = consultation.status === "ready_for_review" || (consultation.status === "completed" && isReferred);

  useEffect(() => {
    setModifying(null);
    setModifyText("");
  }, [consultation.messages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [consultation.messages]);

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

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="border-b border-slate-200 px-8 py-4 flex items-center justify-between bg-white">
        <div>
          <h1 className="text-sm font-semibold">AI Clinical Intake</h1>
          <p className="text-xs text-slate-400">
            Every suggestion below must be reviewed before use.
            {consultation.ai_provider && consultation.ai_model && (
              <span className="ml-1.5 text-slate-300">
                · {modelLabel(consultation.ai_provider, consultation.ai_model)}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isReferred && <Badge tone="teal">Referred to you</Badge>}
          <Badge
            tone={
              consultation.status === "completed"
                ? "teal"
                : consultation.status === "ready_for_review"
                ? "green"
                : "amber"
            }
          >
            {consultation.status === "completed"
              ? "Completed"
              : consultation.status === "ready_for_review"
              ? "Ready for review"
              : "Gathering history"}
          </Badge>
          <button
            onClick={() => setReferring(true)}
            className="text-xs font-medium text-slate-500 hover:text-teal-700 border border-slate-200 hover:border-teal-300 rounded-lg px-3 py-1.5"
          >
            Refer case
          </button>
        </div>
      </div>

      {referring && (
        <ReferCaseModal
          consultationId={consultation.id}
          onClose={() => setReferring(false)}
          onReferred={() => setReferring(false)}
        />
      )}

      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4 max-w-2xl mx-auto w-full">
        {consultation.messages.map((m, i) => {
          if (m.role === "user") {
            return (
              <div key={i} className="flex flex-col items-end">
                {m.author && <p className="text-[0.65rem] text-slate-400 mb-0.5 mr-1">{m.author}</p>}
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
            const isLatest = i === consultation.messages.length - 1;
            return (
              <div key={i} className="flex justify-start">
                <div className="bg-white border border-emerald-200 rounded-2xl rounded-bl-sm px-4 py-3 max-w-md text-sm shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p>
                      <span className="font-medium text-emerald-700">Assessment is: </span>
                      {assessmentSynopsis(parsed.assessment)}
                    </p>
                    <SpeakButton text={assessmentSynopsis(parsed.assessment)} />
                  </div>
                  {isLatest && canInteract && !modifying && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={onProceedToReview}
                        className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium rounded-lg px-4 py-1.5"
                      >
                        Proceed
                      </button>
                      <button
                        onClick={() => setModifying("modify")}
                        className="bg-white border border-slate-300 hover:border-teal-400 text-slate-700 text-xs font-medium rounded-lg px-4 py-1.5"
                      >
                        Modify
                      </button>
                      {isReferred && (
                        <button
                          onClick={() => setModifying("check")}
                          className="bg-white border border-teal-300 hover:border-teal-500 text-teal-700 text-xs font-medium rounded-lg px-4 py-1.5"
                        >
                          Check
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          }
          return (
            <div key={i} className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 max-w-md text-sm shadow-sm">
                {parsed.thinking_note && (
                  <p className="text-xs text-slate-400 italic mb-1">{parsed.thinking_note}</p>
                )}
                <div className="flex items-start justify-between gap-2">
                  <p>{parsed.question}</p>
                  {parsed.question && <SpeakButton text={parsed.question} />}
                </div>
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
        {busy && modifying && (
          <>
            <div className="flex flex-col items-end">
              <div className="bg-teal-700/70 text-white rounded-2xl rounded-br-sm px-4 py-2 max-w-md text-sm">
                {modifyText}
              </div>
            </div>
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 max-w-md text-sm shadow-sm text-slate-400 italic">
                Thinking…
              </div>
            </div>
          </>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-200 bg-white px-8 py-4">
        {modifying ? (
          <form
            className="max-w-2xl mx-auto flex flex-col items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!modifyText.trim()) return;
              onSend(modifyText.trim());
            }}
          >
            <p className="w-full text-xs text-slate-400">
              {modifying === "check"
                ? "Add your observation as the referred doctor — this reply appears on your side of the chat, below."
                : "What should be reconsidered? Your reply appears on your side of the chat, below."}
            </p>
            <div className="w-full flex items-start gap-2">
              <textarea
                autoFocus
                disabled={busy}
                rows={2}
                className="input text-sm flex-1"
                placeholder={
                  modifying === "check"
                    ? "Add your observation as the referred doctor…"
                    : "e.g. Have you considered checking for a thyroid disorder?"
                }
                value={modifyText}
                onChange={(e) => setModifyText(e.target.value)}
              />
              <MicButton
                disabled={busy}
                onTranscript={(t) => setModifyText((prev) => (prev ? `${prev} ${t}` : t))}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setModifying(null);
                  setModifyText("");
                }}
                className="text-xs text-slate-500 hover:text-teal-700 px-2"
              >
                Cancel
              </button>
              <button
                disabled={busy || !modifyText.trim()}
                className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-xs font-medium rounded-lg px-4 py-1.5"
              >
                {busy ? "Sending…" : modifying === "check" ? "Send observation" : "Send feedback"}
              </button>
            </div>
          </form>
        ) : consultation.status === "completed" && !isReferred ? (
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3 bg-teal-50 border border-teal-200 rounded-lg px-4 py-3">
            <p className="text-sm text-teal-800">This consultation was completed and signed.</p>
            {consultation.prescription_id && (
              <Link
                href={`/prescriptions/${consultation.prescription_id}`}
                className="text-sm font-medium text-teal-700 whitespace-nowrap"
              >
                View prescription →
              </Link>
            )}
          </div>
        ) : canInteract ? (
          <p className="max-w-2xl mx-auto text-center text-xs text-slate-400">
            {consultation.status === "completed"
              ? "This case was already signed by the primary doctor. Proceed to co-sign, or Modify/Check the assessment above."
              : "Proceed or Modify the assessment above."}
          </p>
        ) : (
          <AnswerComposer
            key={consultation.messages.length}
            aiTurn={latestAiTurn}
            busy={busy}
            onSend={onSend}
          />
        )}
      </div>
    </div>
  );
}
