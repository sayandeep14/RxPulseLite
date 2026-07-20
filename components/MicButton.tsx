"use client";

import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

// Voice input for a text field — dictated text is appended (never overwritten) by the
// caller's onTranscript handler, so the doctor/patient can review and edit before sending.
// Renders nothing when the browser has no SpeechRecognition support (Safari/older Firefox)
// rather than showing a button that can never work.
export function MicButton({
  onTranscript,
  disabled,
  className = "",
}: {
  onTranscript: (text: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const { isSupported, isListening, error, start, stop } = useSpeechRecognition({
    onFinalTranscript: onTranscript,
  });

  if (!isSupported) return null;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => (isListening ? stop() : start())}
      aria-label={isListening ? "Stop voice input" : "Voice input"}
      aria-pressed={isListening}
      title={
        error === "permission-denied"
          ? "Microphone access denied — check your browser's site permissions"
          : isListening
          ? "Listening… click to stop"
          : "Speak instead of typing"
      }
      className={`shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors disabled:opacity-50 disabled:pointer-events-none ${
        isListening
          ? "bg-teal-700 border-teal-700 text-white animate-pulse"
          : error === "permission-denied"
          ? "bg-white border-rose-300 text-rose-500 hover:border-rose-400"
          : "bg-white border-slate-300 text-slate-500 hover:border-teal-400 hover:text-teal-700"
      } ${className}`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M3 8v.5a5 5 0 0 0 10 0V8M8 13.5v1.5M5.5 15h5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
