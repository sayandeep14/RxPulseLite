"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/Button";
import type { Prescription } from "@/lib/types";

export function CosignPanel({
  prescription,
  busy,
  onSign,
}: {
  prescription: Prescription;
  busy: boolean;
  onSign: (esignName: string, pin: string, note: string) => void;
}) {
  const [esignName, setEsignName] = useState("");
  const [pin, setPin] = useState("");
  const [note, setNote] = useState("");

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
            <h2 className="font-semibold">Co-sign this prescription</h2>
            <p className="text-xs text-teal-50/90">
              Add your endorsement or amendment — the original diagnosis and medicines stay as {prescription.doctor_name} recorded them.
            </p>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 mb-5">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Signed by</p>
          <p className="text-sm text-slate-700">
            <span className="font-medium">{prescription.doctor_name}</span> — {prescription.diagnosis}
          </p>
        </div>

        <Field label="Note (optional)" hint="e.g. concurring opinion, amendment, or additional advice.">
          <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>

        <div className="grid sm:grid-cols-2 gap-3 mt-3">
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

        <Button
          variant="glow"
          disabled={busy || !esignName.trim() || pin.length !== 4}
          onClick={() => onSign(esignName, pin, note)}
          className="w-full mt-5"
        >
          {busy ? "Co-signing…" : "Co-sign"}
        </Button>
      </div>
    </motion.div>
  );
}
