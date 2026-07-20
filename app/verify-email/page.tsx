"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PulseLogo } from "@/components/PulseLogo";
import { verifyEmailToken } from "@/lib/api-client";

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"checking" | "success" | "error">("checking");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    verifyEmailToken(token)
      .then((d) => {
        setStatus("success");
        setEmail(d.email);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err.message);
      });
  }, [token]);

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-16 min-h-screen bg-slate-50">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-sm p-8 text-center">
        <div className="flex justify-center mb-4">
          <PulseLogo />
        </div>

        {status === "checking" && <p className="text-sm text-slate-500">Verifying…</p>}

        {status === "success" && (
          <>
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl mx-auto mb-3">
              ✓
            </div>
            <h1 className="text-lg font-semibold text-slate-800">Email verified</h1>
            <p className="text-sm text-slate-500 mt-1">{email} is now confirmed on your RxPulse profile.</p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-2xl mx-auto mb-3">
              ✕
            </div>
            <h1 className="text-lg font-semibold text-slate-800">Verification failed</h1>
            <p className="text-sm text-slate-500 mt-1">{message}</p>
          </>
        )}

        <Link
          href="/settings"
          className="inline-block mt-6 text-sm font-medium text-teal-700 hover:text-teal-800"
        >
          Go to Settings →
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailInner />
    </Suspense>
  );
}
