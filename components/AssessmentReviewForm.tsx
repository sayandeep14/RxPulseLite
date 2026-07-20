"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/ui/Button";
import { BrandPickerModal } from "@/components/BrandPickerModal";
import type { Assessment, BrandOption, Medicine } from "@/lib/types";

export type ReviewFormValues = {
  diagnosis: string;
  medicines: Medicine[];
  tests: string[];
  advice: string;
};

// Defensive net in case the AI still embeds a brand in the generic name despite the
// system prompt forbidding it (e.g. "Paracetamol (Dolo 650)") — strips the parenthetical
// so the "More" brand picker keeps working from a clean generic name.
function stripEmbeddedBrand(name: string): string {
  return name.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

function SectionCard({
  index,
  title,
  hint,
  action,
  children,
}: {
  index: number;
  title: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      custom={index}
      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          {hint && <p className="text-xs text-slate-400 mt-0.5">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </motion.div>
  );
}

export function AssessmentReviewForm({
  assessment,
  busy,
  savingDraft,
  onSaveDraft,
  onProceed,
}: {
  assessment: Assessment;
  busy: boolean;
  savingDraft: boolean;
  onSaveDraft: (values: ReviewFormValues) => void;
  onProceed: (values: ReviewFormValues) => void;
}) {
  const [diagnosis, setDiagnosis] = useState(assessment.most_likely_diagnosis || "");
  const [medicines, setMedicines] = useState<Medicine[]>(
    (assessment.suggested_medicines || []).map((m) => ({ ...m, name: stripEmbeddedBrand(m.name) }))
  );
  const [tests, setTests] = useState((assessment.recommended_tests || []).join("\n"));
  const [advice, setAdvice] = useState(assessment.advice || "");
  const [brandPickerIndex, setBrandPickerIndex] = useState<number | null>(null);

  function currentValues(): ReviewFormValues {
    return {
      diagnosis,
      medicines,
      tests: tests
        .split("\n")
        .map((t) => t.trim())
        .filter(Boolean),
      advice,
    };
  }

  function updateMed(i: number, field: keyof Medicine, value: string) {
    setMedicines((prev) => prev.map((m, idx) => (idx === i ? { ...m, [field]: value } : m)));
  }
  function removeMed(i: number) {
    setMedicines((prev) => prev.filter((_, idx) => idx !== i));
  }
  function addMed() {
    setMedicines((prev) => [...prev, { name: "", dosage: "", frequency: "", duration: "" }]);
  }

  return (
    <div className="space-y-4">
      {(assessment.confidence || assessment.summary || (assessment.differential_diagnoses?.length ?? 0) > 0) && (
        <SectionCard index={0} title="AI clinical summary">
          {assessment.confidence && (
            <Badge
              tone={
                assessment.confidence === "high" ? "green" : assessment.confidence === "moderate" ? "amber" : "slate"
              }
            >
              Confidence: {assessment.confidence}
            </Badge>
          )}
          {assessment.summary && <p className="text-sm text-slate-600 leading-relaxed mt-3">{assessment.summary}</p>}
          {assessment.differential_diagnoses && assessment.differential_diagnoses.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">
                Differentials considered
              </p>
              <p className="text-sm text-slate-600">{assessment.differential_diagnoses.join(", ")}</p>
            </div>
          )}
        </SectionCard>
      )}

      {assessment.red_flags && assessment.red_flags.length > 0 && (
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="show"
          custom={1}
          className="bg-rose-50 border border-rose-200 rounded-2xl p-5"
        >
          <p className="text-sm font-semibold text-rose-700 mb-1.5 flex items-center gap-1.5">
            <span>⚠</span> Red flags to double-check
          </p>
          <ul className="text-sm text-rose-700 space-y-1">
            {assessment.red_flags.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span>•</span> {r}
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      <SectionCard index={2} title="Diagnosis" hint="Editable">
        <input className="input" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
      </SectionCard>

      <SectionCard index={3} title="Recommended tests" hint="One per line, editable">
        <textarea className="input" rows={3} value={tests} onChange={(e) => setTests(e.target.value)} />
      </SectionCard>

      <SectionCard
        index={4}
        title="Medicines"
        hint="Editable"
        action={
          <button onClick={addMed} className="text-xs text-teal-700 font-medium hover:text-teal-800">
            + Add medicine
          </button>
        }
      >
        <div className="space-y-2.5">
          {medicines.map((m, i) => (
            <div key={i} className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1.3fr_1fr_auto_auto] gap-2 items-center">
                <input
                  className="input bg-white"
                  placeholder="Name"
                  value={m.name}
                  onChange={(e) => updateMed(i, "name", e.target.value)}
                />
                <input
                  className="input bg-white"
                  placeholder="Dosage"
                  value={m.dosage}
                  onChange={(e) => updateMed(i, "dosage", e.target.value)}
                />
                <input
                  className="input bg-white"
                  placeholder="Frequency"
                  value={m.frequency}
                  onChange={(e) => updateMed(i, "frequency", e.target.value)}
                />
                <input
                  className="input bg-white"
                  placeholder="Duration"
                  value={m.duration}
                  onChange={(e) => updateMed(i, "duration", e.target.value)}
                />
                <button
                  type="button"
                  disabled={!m.name.trim()}
                  onClick={() => setBrandPickerIndex(i)}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 disabled:opacity-40 disabled:pointer-events-none border border-teal-200 hover:border-teal-400 rounded-lg px-3 py-1.5 whitespace-nowrap"
                >
                  More
                </button>
                <button
                  onClick={() => removeMed(i)}
                  aria-label="Remove medicine"
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  ✕
                </button>
              </div>
              {m.brand_name && (
                <p className="text-xs text-teal-700 mt-1.5 flex items-center gap-1.5">
                  📍 Suggested brand: <span className="font-medium">{m.brand_name}</span>
                  {m.brand_manufacturer && <span className="text-slate-400">({m.brand_manufacturer})</span>}
                  <button
                    type="button"
                    onClick={() => updateMed(i, "brand_name", "")}
                    className="text-slate-400 hover:text-rose-600 ml-1"
                    aria-label="Clear suggested brand"
                  >
                    ✕
                  </button>
                </p>
              )}
            </div>
          ))}
          {medicines.length === 0 && (
            <p className="text-sm text-slate-400 py-2 text-center">No medicines added.</p>
          )}
        </div>
      </SectionCard>

      {brandPickerIndex !== null && (
        <BrandPickerModal
          genericName={medicines[brandPickerIndex]?.name ?? ""}
          currentBrand={medicines[brandPickerIndex] ?? null}
          onSelect={(brand: BrandOption | null) => {
            setMedicines((prev) =>
              prev.map((m, idx) =>
                idx === brandPickerIndex
                  ? { ...m, brand_name: brand?.brand_name ?? undefined, brand_manufacturer: brand?.manufacturer ?? undefined }
                  : m
              )
            );
            setBrandPickerIndex(null);
          }}
          onClose={() => setBrandPickerIndex(null)}
        />
      )}

      <SectionCard index={5} title="Advice for patient" hint="Editable">
        <textarea className="input" rows={2} value={advice} onChange={(e) => setAdvice(e.target.value)} />
      </SectionCard>

      <motion.div variants={fadeUp} initial="hidden" animate="show" custom={6} className="flex gap-3 pt-1">
        <Button variant="secondary" disabled={savingDraft} onClick={() => onSaveDraft(currentValues())} className="flex-1">
          {savingDraft ? "Saving…" : "Save draft"}
        </Button>
        <Button
          variant="glow"
          disabled={busy || !diagnosis.trim()}
          onClick={() => onProceed(currentValues())}
          className="flex-1"
        >
          Proceed to e-sign →
        </Button>
      </motion.div>
    </div>
  );
}
