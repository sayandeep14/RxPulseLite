"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { PulseLogo } from "@/components/PulseLogo";
import { PrescriptionDocument } from "@/components/PrescriptionDocument";
import {
  checkRxShareLink,
  getRxGuestView,
  sendRxGuestOtp,
  verifyRxGuestOtp,
} from "@/lib/api-client";
import type { GuestChatTurn, Prescription } from "@/lib/types";

type Channel = "phone" | "email";
type Stage = "loading" | "invalid" | "entry" | "code" | "viewing";

export default function GuestRxPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [stage, setStage] = useState<Stage>("loading");
  const [channels, setChannels] = useState<{ phone: boolean; email: boolean }>({ phone: false, email: false });
  const [channel, setChannel] = useState<Channel>("phone");
  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [chat, setChat] = useState<GuestChatTurn[]>([]);

  useEffect(() => {
    checkRxShareLink(token)
      .then((d) => {
        setChannels(d.channels);
        setChannel(d.channels.phone ? "phone" : "email");
        setStage("entry");
      })
      .catch(() => setStage("invalid"));
  }, [token]);

  // If a guest cookie from an earlier visit (within the 1hr window) is already valid,
  // /view will succeed straight away without requiring a fresh OTP.
  useEffect(() => {
    if (stage !== "entry") return;
    getRxGuestView(token)
      .then((d) => {
        setPrescription(d.prescription);
        setChat(d.chat);
        setStage("viewing");
      })
      .catch(() => {
        /* not verified yet — stay on entry */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, token]);

  async function requestCode() {
    setBusy(true);
    setError(null);
    try {
      await sendRxGuestOtp(token, channel, contact);
      setStage("code");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmCode() {
    setBusy(true);
    setError(null);
    try {
      await verifyRxGuestOtp(token, channel, contact, code);
      const d = await getRxGuestView(token);
      setPrescription(d.prescription);
      setChat(d.chat);
      setStage("viewing");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (stage === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <PulseLogo />
      </div>
    );
  }

  if (stage === "invalid") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-sm p-8 text-center">
          <PulseLogo />
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-2xl mx-auto mt-4 mb-3">
            ✕
          </div>
          <h1 className="text-lg font-semibold text-slate-800">Link not found</h1>
          <p className="text-sm text-slate-500 mt-1">This prescription link is invalid or no longer available.</p>
        </div>
      </div>
    );
  }

  if (stage === "viewing" && prescription) {
    return (
      <div className="min-h-screen bg-slate-100/60 flex flex-col items-center px-4 py-10">
        <div className="mb-6">
          <PulseLogo />
        </div>
        <PrescriptionDocument prescription={prescription} />

        {chat.length > 0 && (
          <div className="w-full max-w-2xl mt-6 bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-sm font-semibold text-slate-800 mb-1">Consultation summary</h2>
            <p className="text-xs text-slate-400 mb-4">
              What was asked and shared during this visit that led to the diagnosis above.
            </p>
            <div className="space-y-3">
              {chat.map((turn, i) =>
                turn.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <div className="bg-teal-700 text-white rounded-2xl rounded-br-sm px-4 py-2 max-w-md text-sm">
                      {turn.content}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex justify-start">
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-2 max-w-md text-sm text-slate-700">
                      {turn.question}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-slate-400 mt-6 max-w-md text-center">
          This is a private, verified view of your prescription. It is not connected to any other
          account or data.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
        <div className="flex justify-center mb-5">
          <PulseLogo />
        </div>
        <h1 className="text-lg font-semibold text-slate-800 text-center">Verify to view your prescription</h1>
        <p className="text-sm text-slate-500 text-center mt-1 mb-5">
          Confirm your phone or email to securely open this prescription.
        </p>

        {error && (
          <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mb-4">
            {error}
          </p>
        )}

        {stage === "entry" && (
          <>
            {channels.phone && channels.email && (
              <div className="flex gap-1 p-1 rounded-xl bg-slate-100 mb-4">
                {(["phone", "email"] as Channel[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setChannel(c);
                      setContact("");
                    }}
                    className={`flex-1 rounded-lg py-1.5 text-sm font-medium transition-colors ${
                      channel === c ? "bg-white text-teal-700 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    {c === "phone" ? "Phone" : "Email"}
                  </button>
                ))}
              </div>
            )}
            <input
              className="input"
              type={channel === "email" ? "email" : "tel"}
              placeholder={channel === "phone" ? "+14155551234" : "you@example.com"}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
            />
            <button
              disabled={busy || !contact.trim()}
              onClick={requestCode}
              className="w-full mt-4 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2.5"
            >
              {busy ? "Sending…" : "Send verification code"}
            </button>
          </>
        )}

        {stage === "code" && (
          <>
            <p className="text-xs text-slate-500 mb-3">
              Enter the code sent to <span className="font-medium text-slate-700">{contact}</span>.
            </p>
            <input
              className="input tracking-[0.3em] text-center"
              maxLength={6}
              inputMode="numeric"
              placeholder="••••••"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
            <button
              disabled={busy || code.length !== 6}
              onClick={confirmCode}
              className="w-full mt-4 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2.5"
            >
              {busy ? "Verifying…" : "Verify & view"}
            </button>
            <button
              onClick={() => {
                setStage("entry");
                setCode("");
                setError(null);
              }}
              className="w-full mt-2 text-xs text-slate-400 hover:text-teal-700"
            >
              ← use a different phone/email
            </button>
          </>
        )}

        <p className="text-xs text-slate-400 text-center mt-6">
          You&rsquo;ll only see this specific prescription — nothing else in RxPulse.
        </p>
      </div>
    </div>
  );
}
