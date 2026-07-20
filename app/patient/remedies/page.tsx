"use client";

import { useEffect, useRef, useState } from "react";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { MicButton } from "@/components/MicButton";
import { SpeakButton } from "@/components/SpeakButton";
import { getRemedyChat, sendRemedyMessage } from "@/lib/patient-api-client";
import type { HomeRemedyChat } from "@/lib/types";

export default function RemediesPage() {
  const [chat, setChat] = useState<HomeRemedyChat | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getRemedyChat()
      .then((d) => setChat(d.chat))
      .catch((e) => setError((e as Error).message));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat?.messages]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(null);
    const message = text.trim();
    setText("");
    try {
      const d = await sendRemedyMessage(message);
      setChat(d.chat);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!chat) return <PageSpinner />;

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)]">
      <div className="border-b border-slate-200 px-8 py-4 bg-white">
        <h1 className="text-sm font-semibold">Home remedies chat</h1>
        <p className="text-xs text-slate-400">
          General wellness tips for minor issues — not a diagnosis. For anything concerning, book an appointment
          instead.
        </p>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4 max-w-2xl mx-auto w-full">
        {chat.messages.length === 0 && (
          <p className="text-sm text-slate-400 text-center mt-12">
            Ask about a minor issue, e.g. &ldquo;What helps with a mild sore throat?&rdquo;
          </p>
        )}
        {chat.messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`rounded-2xl px-4 py-2 max-w-md text-sm shadow-sm ${
                m.role === "user"
                  ? "bg-teal-700 text-white rounded-br-sm"
                  : "bg-white border border-slate-200 rounded-bl-sm whitespace-pre-wrap"
              }`}
            >
              {m.role === "assistant" ? (
                <div className="flex items-start justify-between gap-2">
                  <span>{m.content}</span>
                  <SpeakButton text={m.content} />
                </div>
              ) : (
                m.content
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-2 text-sm text-slate-400">
              Thinking…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={submit} className="border-t border-slate-200 bg-white px-8 py-4">
        <div className="flex gap-2 max-w-2xl mx-auto w-full">
          <input
            autoFocus
            disabled={busy}
            className="input flex-1"
            placeholder="Describe a minor issue…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <MicButton disabled={busy} onTranscript={(t) => setText((prev) => (prev ? `${prev} ${t}` : t))} />
          <button
            disabled={busy || !text.trim()}
            className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-5"
          >
            {busy ? "…" : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}
