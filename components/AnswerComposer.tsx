"use client";

import { useState } from "react";
import { MicButton } from "@/components/MicButton";
import type { AiTurn } from "@/lib/types";

export function AnswerComposer({
  aiTurn,
  busy,
  onSend,
}: {
  aiTurn: AiTurn | null;
  busy: boolean;
  onSend: (answer: string) => void;
}) {
  const type = aiTurn?.question_type ?? "text";
  const [freeTextMode, setFreeTextMode] = useState(type === "text");
  const [textValue, setTextValue] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [scaleValue, setScaleValue] = useState<number | null>(null);

  const scaleMin = aiTurn?.scale_min ?? 1;
  const scaleMax = aiTurn?.scale_max ?? 10;

  function reset() {
    setTextValue("");
    setSelected([]);
    setScaleValue(null);
  }

  function send(value: string) {
    if (!value.trim()) return;
    onSend(value.trim());
    reset();
  }

  function toggleOption(opt: string) {
    if (type === "single_choice") {
      setSelected([opt]);
    } else {
      setSelected((prev) => (prev.includes(opt) ? prev.filter((o) => o !== opt) : [...prev, opt]));
    }
  }

  if (freeTextMode || type === "text") {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(textValue);
        }}
        className="flex flex-col gap-2 max-w-2xl mx-auto w-full"
      >
        <div className="flex gap-2">
          <input
            autoFocus
            disabled={busy}
            className="input flex-1"
            placeholder="Type the doctor's answer to the AI's question…"
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
          />
          <MicButton
            disabled={busy}
            onTranscript={(t) => setTextValue((prev) => (prev ? `${prev} ${t}` : t))}
          />
          <button
            disabled={busy || !textValue.trim()}
            className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-5"
          >
            {busy ? "…" : "Send"}
          </button>
        </div>
        {type !== "text" && (
          <button
            type="button"
            onClick={() => setFreeTextMode(false)}
            className="self-start text-xs text-teal-700 font-medium"
          >
            ← back to quick answers
          </button>
        )}
      </form>
    );
  }

  if (type === "single_choice" || type === "multi_choice") {
    const options = aiTurn?.options ?? [];
    return (
      <div className="max-w-2xl mx-auto w-full">
        <div className="flex flex-wrap gap-2">
          {options.map((opt) => {
            const isSelected = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                data-testid="answer-option"
                disabled={busy}
                onClick={() => toggleOption(opt)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors disabled:opacity-50 disabled:pointer-events-none ${
                  isSelected
                    ? "bg-teal-700 border-teal-700 text-white"
                    : "bg-white border-slate-300 text-slate-700 hover:border-teal-400"
                }`}
              >
                <span
                  className={`w-3.5 h-3.5 border flex items-center justify-center shrink-0 ${
                    type === "single_choice" ? "rounded-full" : "rounded-sm"
                  } ${isSelected ? "bg-white border-white" : "border-current"}`}
                >
                  {isSelected && (
                    <span className={`bg-teal-700 ${type === "single_choice" ? "rounded-full w-2 h-2" : "w-2 h-2"}`} />
                  )}
                </span>
                {opt}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3 mt-3">
          <button
            disabled={busy || selected.length === 0}
            data-testid="answer-send"
            onClick={() => send(selected.join(", "))}
            className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-5 py-2"
          >
            {busy ? "…" : "Send answer"}
          </button>
          <button
            type="button"
            onClick={() => setFreeTextMode(true)}
            className="text-xs text-slate-500 hover:text-teal-700"
          >
            Prefer to type instead?
          </button>
        </div>
      </div>
    );
  }

  if (type === "scale") {
    const value = scaleValue ?? Math.round((scaleMin + scaleMax) / 2);
    return (
      <div className="max-w-2xl mx-auto w-full">
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{aiTurn?.scale_min_label || scaleMin}</span>
            <span className="text-2xl font-semibold text-teal-700">{value}</span>
            <span>{aiTurn?.scale_max_label || scaleMax}</span>
          </div>
          <input
            data-testid="answer-scale"
            type="range"
            disabled={busy}
            min={scaleMin}
            max={scaleMax}
            value={value}
            onChange={(e) => setScaleValue(Number(e.target.value))}
            className="w-full accent-teal-600 disabled:opacity-50"
          />
        </div>
        <div className="flex items-center gap-3 mt-3">
          <button
            disabled={busy}
            data-testid="answer-send"
            onClick={() => send(String(value))}
            className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-5 py-2"
          >
            {busy ? "…" : "Send answer"}
          </button>
          <button
            type="button"
            onClick={() => setFreeTextMode(true)}
            className="text-xs text-slate-500 hover:text-teal-700"
          >
            Prefer to type instead?
          </button>
        </div>
      </div>
    );
  }

  return null;
}
