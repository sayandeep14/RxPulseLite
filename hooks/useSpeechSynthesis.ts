"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

function subscribeNoop() {
  return () => {};
}
function getIsSupportedSnapshot(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}
function getIsSupportedServerSnapshot(): boolean {
  return false;
}

// Only one utterance is ever allowed to speak at a time across the whole app — speak()
// unconditionally cancels whatever's in flight first, so clicking a second SpeakButton always
// wins immediately rather than queueing behind the first.
export function useSpeechSynthesis() {
  const isSupported = useSyncExternalStore(subscribeNoop, getIsSupportedSnapshot, getIsSupportedServerSnapshot);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentText, setCurrentText] = useState<string | null>(null);
  // Every SpeakButton mounts its own instance of this hook, but window.speechSynthesis is a
  // single global API — without this flag, one instance's unmount-cleanup would cancel
  // whatever ANY instance is currently speaking, not just its own utterance.
  const isMineRef = useRef(false);

  useEffect(() => {
    return () => {
      if (isMineRef.current && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function speak(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    isMineRef.current = true;
    utterance.onstart = () => {
      setIsSpeaking(true);
      setCurrentText(text);
    };
    utterance.onend = () => {
      isMineRef.current = false;
      setIsSpeaking(false);
      setCurrentText(null);
    };
    utterance.onerror = () => {
      isMineRef.current = false;
      setIsSpeaking(false);
      setCurrentText(null);
    };
    window.speechSynthesis.speak(utterance);
  }

  function cancel() {
    if (isMineRef.current && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    isMineRef.current = false;
    setIsSpeaking(false);
    setCurrentText(null);
  }

  return { isSupported, isSpeaking, currentText, speak, cancel };
}
