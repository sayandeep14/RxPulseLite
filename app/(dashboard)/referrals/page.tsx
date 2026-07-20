"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Badge } from "@/components/Badge";
import { listReferrals, respondToReferral } from "@/lib/api-client";
import type { Referral } from "@/lib/types";

export default function ReferralsPage() {
  const [referrals, setReferrals] = useState<Referral[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    load();
  }, []);

  function load() {
    listReferrals()
      .then((d) => setReferrals(d.referrals))
      .catch((e) => setError((e as Error).message));
  }

  async function respond(id: number, action: "accept" | "decline") {
    setBusyId(id);
    setError(null);
    try {
      await respondToReferral(id, action);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  if (!referrals) return <PageSpinner />;

  const pending = referrals.filter((r) => r.status === "pending");
  const accepted = referrals.filter((r) => r.status === "accepted");
  const declined = referrals.filter((r) => r.status === "declined");

  return (
    <div className="flex-1 p-8 max-w-3xl mx-auto w-full">
      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-2xl font-semibold"
      >
        Referrals
      </motion.h1>
      <p className="text-slate-500 mt-1">Cases other doctors have referred to you for a second opinion.</p>

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {referrals.length === 0 && <p className="text-sm text-slate-400 mt-8">No referrals yet.</p>}

      {pending.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Awaiting your response</h2>
          <div className="space-y-3">
            {pending.map((r) => (
              <div key={r.id} className="bg-white border border-amber-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{r.patient_name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Referred by {r.referred_by_name} · {r.referred_by_specialty}
                    </p>
                  </div>
                  <Badge tone="amber">Pending</Badge>
                </div>
                {r.note && <p className="text-sm text-slate-600 mt-2">&ldquo;{r.note}&rdquo;</p>}
                <div className="flex gap-2 mt-3">
                  <button
                    disabled={busyId === r.id}
                    onClick={() => respond(r.id, "accept")}
                    className="text-sm font-medium bg-teal-700 hover:bg-teal-800 text-white rounded-lg px-4 py-1.5 disabled:opacity-50"
                  >
                    Accept
                  </button>
                  <button
                    disabled={busyId === r.id}
                    onClick={() => respond(r.id, "decline")}
                    className="text-sm font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg px-4 py-1.5 disabled:opacity-50"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {accepted.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Accepted</h2>
          <div className="space-y-2">
            {accepted.map((r) => (
              <Link
                key={r.id}
                href={`/consultations/${r.consultation_id}`}
                className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-teal-300 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">{r.patient_name}</p>
                  <p className="text-xs text-slate-400">Referred by {r.referred_by_name}</p>
                </div>
                <span className="text-teal-700 text-sm">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {declined.length > 0 && (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-slate-500 mb-3">Declined</h2>
          <div className="space-y-2">
            {declined.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between bg-white border border-slate-100 rounded-lg px-4 py-3 opacity-60"
              >
                <p className="text-sm font-medium">{r.patient_name}</p>
                <Badge>Declined</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
