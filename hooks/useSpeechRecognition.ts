"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type SpeechRecognitionError = "permission-denied" | "no-speech" | "other";

function subscribeNoop() {
  return () => {};
}
function getIsSupportedSnapshot(): boolean {
  return typeof window !== "undefined" && !!(window.SpeechRecognition ?? window.webkitSpeechRecognition);
}
function getIsSupportedServerSnapshot(): boolean {
  return false;
}

// One utterance per call, English only for now — mirrors the doctor-review workflow where
// dictated text lands in an editable field the user reviews before sending, not a live
// transcript. `continuous`/`interimResults` are deliberately off to keep this simple and
// reliable; live streaming can be added later if needed.
export function useSpeechRecognition(opts: { onFinalTranscript: (text: string) => void }) {
  // Browser capability is static and unknown at SSR time — useSyncExternalStore renders
  // `false` on the server and reconciles to the real value after mount, without the
  // hydration-mismatch warning a useEffect+setState toggle would otherwise trigger.
  const isSupported = useSyncExternalStore(subscribeNoop, getIsSupportedSnapshot, getIsSupportedServerSnapshot);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<SpeechRecognitionError | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const onFinalTranscriptRef = useRef(opts.onFinalTranscript);

  useEffect(() => {
    onFinalTranscriptRef.current = opts.onFinalTranscript;
  }, [opts.onFinalTranscript]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  function start() {
    if (typeof window === "undefined") return;
    const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[event.results.length - 1]?.[0]?.transcript ?? "";
      if (transcript.trim()) onFinalTranscriptRef.current(transcript.trim());
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "permission-denied") {
        setError("permission-denied");
      } else if (event.error === "no-speech") {
        setError("no-speech");
      } else {
        setError("other");
      }
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setError(null);
    setIsListening(true);
    recognition.start();
  }

  function stop() {
    recognitionRef.current?.abort();
    setIsListening(false);
  }

  return { isSupported, isListening, error, start, stop };
}
