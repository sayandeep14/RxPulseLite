"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/Button";
import type { ReviewFormValues } from "@/components/AssessmentReviewForm";

export function ESignPanel({
  values,
  busy,
  onSign,
  onBack,
}: {
  values: ReviewFormValues;
  busy: boolean;
  onSign: (esignName: string, pin: string) => void;
  onBack: () => void;
}) {
  const [esignName, setEsignName] = useState("");
  const [pin, setPin] = useState("");

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="bg-white border border-teal-200 rounded-2xl shadow-[0_8px_30px_-12px_rgba(13,148,136,0.25)] overflow-hidden"
    >
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 px-6 py-5 text-white">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-lg">✍️</span>
          <div>
            <h2 className="font-semibold">E-sign to finalize</h2>
            <p className="text-xs text-teal-50/90">This will generate the official prescription record.</p>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 mb-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">You're confirming</p>
          <p className="text-sm text-slate-700">
            <span className="font-medium">{values.diagnosis || "—"}</span>
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {values.medicines.length} medicine{values.medicines.length === 1 ? "" : "s"}
            {values.tests.length > 0 ? ` · ${values.tests.length} test${values.tests.length === 1 ? "" : "s"}` : ""}
          </p>
        </div>

        <p className="text-xs text-slate-400 mb-4">
          By signing, you confirm you have personally reviewed and approved this diagnosis and prescription.
        </p>

        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Type your full name">
            <input className="input" value={esignName} onChange={(e) => setEsignName(e.target.value)} />
          </Field>
          <Field label="4-digit PIN">
            <input
              className="input tracking-[0.3em]"
              maxLength={4}
              inputMode="numeric"
              placeholder="••••"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
        </div>

        <div className="flex gap-2 mt-5">
          <Button variant="secondary" onClick={onBack}>
            Back
          </Button>
          <Button
            variant="glow"
            disabled={busy || !esignName.trim() || pin.length !== 4}
            onClick={() => onSign(esignName, pin)}
            className="flex-1"
          >
            {busy ? "Signing…" : "Sign & generate prescription"}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
