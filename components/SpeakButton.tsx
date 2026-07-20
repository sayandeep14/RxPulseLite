"use client";

import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";

// Reads a message aloud on demand — never autoplays. Renders nothing when the browser has
// no speechSynthesis support. Clicking any SpeakButton cancels whatever other one is speaking
// (enforced inside useSpeechSynthesis), so only one is ever active at a time.
export function SpeakButton({ text, className = "" }: { text: string; className?: string }) {
  const { isSupported, isSpeaking, currentText, speak, cancel } = useSpeechSynthesis();
  const isThisSpeaking = isSpeaking && currentText === text;

  if (!isSupported || !text.trim()) return null;

  return (
    <button
      type="button"
      onClick={() => (isThisSpeaking ? cancel() : speak(text))}
      aria-label={isThisSpeaking ? "Stop reading aloud" : "Read aloud"}
      aria-pressed={isThisSpeaking}
      title={isThisSpeaking ? "Stop reading aloud" : "Read aloud"}
      className={`shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-md text-slate-400 hover:text-teal-700 hover:bg-teal-50 transition-colors ${
        isThisSpeaking ? "text-teal-700 bg-teal-50" : ""
      } ${className}`}
    >
      {isThisSpeaking ? (
        <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden>
          <rect x="1.5" y="1.5" width="10" height="10" rx="1.5" fill="currentColor" />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M2 6v4h3l4 3V3L5 6H2Z" fill="currentColor" />
          <path
            d="M11 5.5a3.5 3.5 0 0 1 0 5M13 3.5a6.5 6.5 0 0 1 0 9"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
}
