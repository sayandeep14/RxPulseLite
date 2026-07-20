// Fixed taxonomy shared by the AI brand classifier and the doctor's per-class priority
// settings UI — freeform class text would never reliably match between the two, so both
// sides are constrained to this exact list.
export const DRUG_CLASSES = [
  "Analgesic/Pain Relief",
  "Antibiotic",
  "Antiviral",
  "Antifungal",
  "Antihypertensive",
  "Antidiabetic",
  "Antihistamine/Allergy",
  "Antacid/GI",
  "Cardiac",
  "Respiratory",
  "Steroid/Anti-inflammatory",
  "Vitamin/Supplement",
  "Dermatological",
  "Psychiatric/Neurological",
  "Other",
] as const;

export type DrugClass = (typeof DRUG_CLASSES)[number];

export function isValidDrugClass(value: string): value is DrugClass {
  return (DRUG_CLASSES as readonly string[]).includes(value);
}

// Empty string is the sentinel for "common/default" priority list — kept as a plain string
// (not NULL) so the doctor_brand_priorities unique constraint behaves as expected.
export const COMMON_PRIORITY_KEY = "";
