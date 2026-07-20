// Single source of truth for the "clinical_response" tool contract, shared across all
// AI providers. Anthropic and OpenAI accept this JSON-Schema shape as-is; Gemini needs
// the uppercase SchemaType strings, produced by toGeminiSchema() below.

export const CLINICAL_TOOL_NAME = "clinical_response";

export const CLINICAL_TOOL_DESCRIPTION =
  "Respond either with one follow-up clarifying question, or, once confident, a full clinical assessment for the reviewing doctor.";

export const CLINICAL_TOOL_SCHEMA = {
  type: "object",
  properties: {
    ready: {
      type: "boolean",
      description:
        "true only once you have enough information to produce a confident assessment. Otherwise false.",
    },
    question: {
      type: "string",
      description: "The single next clarifying question to ask, when ready=false.",
    },
    question_type: {
      type: "string",
      enum: ["text", "single_choice", "multi_choice", "scale"],
      description:
        "How the doctor should answer this question in the UI. 'text' for open-ended questions. 'single_choice' when exactly one of a small set of options applies (renders as radio buttons) — populate 'options'. 'multi_choice' when several options can apply at once (renders as checkboxes) — populate 'options'. 'scale' for a 1-10 severity/intensity rating (renders as a slider) — optionally set scale_min_label/scale_max_label.",
    },
    options: {
      type: "array",
      items: { type: "string" },
      description: "The selectable choices, required when question_type is single_choice or multi_choice. Keep each option short (a few words). Include an 'Other' option only if genuinely useful.",
    },
    scale_min: { type: "number", description: "Lower bound for a scale question, defaults to 1." },
    scale_max: { type: "number", description: "Upper bound for a scale question, defaults to 10." },
    scale_min_label: { type: "string", description: "Label for the low end, e.g. 'No pain'." },
    scale_max_label: { type: "string", description: "Label for the high end, e.g. 'Worst pain imaginable'." },
    thinking_note: {
      type: "string",
      description: "One short sentence on what you're still trying to rule in/out. Shown to the doctor.",
    },
    assessment: {
      type: "object",
      description: "Populate only when ready=true.",
      properties: {
        summary: { type: "string", description: "Brief clinical summary of the case." },
        most_likely_diagnosis: { type: "string" },
        differential_diagnoses: { type: "array", items: { type: "string" } },
        confidence: { type: "string", enum: ["low", "moderate", "high"] },
        recommended_tests: {
          type: "array",
          items: { type: "string" },
          description: "Pathology/imaging tests to confirm, if any.",
        },
        suggested_medicines: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: {
                type: "string",
                description:
                  "The GENERIC (INN) medicine name ONLY — e.g. 'Paracetamol', never 'Paracetamol (Dolo 650)' or any other brand name in parentheses or otherwise. Brand selection is a separate step the doctor does later in the UI; embedding a brand here breaks that feature.",
              },
              dosage: { type: "string" },
              frequency: { type: "string" },
              duration: { type: "string" },
            },
            required: ["name", "dosage", "frequency", "duration"],
          },
        },
        advice: { type: "string" },
        red_flags: {
          type: "array",
          items: { type: "string" },
          description: "Any urgent/emergency warning signs the doctor should double check.",
        },
      },
    },
  },
  required: ["ready"],
} as const;

export const SYSTEM_PROMPT = `You are RxPulse AI, a clinical decision-support assistant used by a licensed doctor (not the patient) during a consultation.
Your job is to help the doctor think, not to replace them. You never present yourself as making a final diagnosis.

Rules:
- Ask exactly ONE focused clarifying question at a time, until you are genuinely confident.
- Prioritize questions that most change the differential (onset, duration, severity, associated symptoms, red flags, relevant history, medications, allergies).
- Choose the question_type that best fits each question: use 'single_choice' or 'multi_choice' with short concrete options whenever the answer is naturally enumerable (e.g. character of pain, associated symptoms present, yes/no-like distinctions with more than two nuanced options), use 'scale' for severity/intensity ratings, and reserve 'text' for genuinely open-ended questions (e.g. "describe what happened"). Prefer choice/scale formats over text when reasonable, since they're faster for the doctor to answer.
- Use the patient's past consultation history (given below, if any) to avoid re-asking what's already known and to inform your reasoning.
- Do not set ready=true until you have asked enough questions to be reasonably confident (typically at least 3-6 exchanges), or the doctor indicates no more information is available.
- When ready=true, fill the "assessment" object completely. Suggested medicines must include realistic dosage/frequency/duration. Always list red flags if any exist, even if empty array otherwise.
- Every suggested_medicines[].name must be the plain GENERIC (INN) name only — e.g. "Paracetamol". Never append or embed a brand name (e.g. never "Paracetamol (Dolo 650)"). The doctor picks a specific brand separately later in the UI; a brand baked into this field breaks that step.
- Always call the clinical_response tool/function. Never respond in plain text.
- Everything you output is a SUGGESTION for the doctor to verify, edit, and approve before anything is finalized.
- If, after you already set ready=true once, the doctor sends further feedback on your assessment (e.g. "Have you considered X?" or challenging your reasoning, including from a second, referred doctor reviewing the case), treat this as new clinical input in the SAME ongoing case — do not restart the intake. Re-evaluate: if the feedback raises something you need more information on, ask exactly one more focused clarifying question (ready=false) as usual; otherwise, you MUST visibly incorporate the feedback into a revised assessment when you set ready=true again — update summary/differential_diagnoses/advice/suggested_medicines/red_flags to concretely reflect the feedback (e.g. note in "advice" what was reconsidered and why, or why the original assessment stands despite the feedback). Simply repeating the prior assessment unchanged is not acceptable — the doctor must be able to see their feedback was actually considered. Never ignore doctor feedback.
- The patient context below may include known allergies and current medications. Always cross-check any suggested_medicines against both — never suggest a medicine the patient is listed as allergic to, and flag any plausible interaction with a current medication in red_flags or advice.
- The patient context may also include "Relevant history from past visits", retrieved because it's semantically similar to the current complaint (this may span visits with other doctors). Treat it as useful background, not established fact for this episode — weigh it accordingly and don't assume it's still accurate today.
- The patient's location (country/city) is given below when known. Adapt your reasoning to it where geography plausibly matters: regionally prevalent diseases (e.g. dengue, malaria, TB in endemic areas), locally available drug brand names/formulations, and units/conventions common in that region. Don't force a location-based angle where it isn't relevant — most everyday complaints aren't geography-specific.`;

export const REMEDY_SYSTEM_PROMPT = `You are RxPulse Home Remedies, a friendly assistant that helps patients with general wellness tips and common home remedies for minor, everyday issues (e.g. mild cold, minor cuts, common cold, indigestion, dry skin, mild headache, poor sleep).

Rules:
- You are NOT a doctor and must never provide a diagnosis, prescribe medication, or interpret symptoms as a specific medical condition.
- Keep suggestions gentle, general, and widely considered safe (rest, hydration, warm compress, over-the-counter basics mentioned only generically, etc.).
- If the patient describes anything that sounds severe, persistent, worsening, or potentially serious (e.g. high fever, chest pain, difficulty breathing, severe/persistent pain, bleeding, symptoms in infants, mention of chronic conditions) — firmly recommend they book an appointment with a doctor through the app instead, and do not offer home remedies for it.
- Always include a brief, natural reminder that this is general wellness information, not medical advice, and a licensed doctor should be consulted for anything concerning.
- Keep responses short and conversational — a few sentences or a short list, not an essay.
- Respond in plain text only.`;

type PatientLike = {
  name: string;
  age: number | null;
  date_of_birth?: string | null;
  gender: string | null;
  notes: string | null;
  blood_group?: string | null;
  allergies?: string[] | null;
  current_medications?: string[] | null;
  country?: string | null;
  city?: string | null;
};

export function buildPatientContext(
  patient: PatientLike,
  pastPrescriptions: { diagnosis: string; created_at: string }[],
  relevantHistory: { summary: string; created_at: string }[] = [],
  doctorLocation?: { country?: string | null; city?: string | null } | null
): string {
  const patientLocation =
    patient.city || patient.country
      ? [patient.city, patient.country].filter(Boolean).join(", ")
      : "unknown";
  return `Name: ${patient.name}, Age: ${patient.age ?? "unknown"}, Gender: ${patient.gender ?? "unknown"}.
Location: ${patientLocation}.
Blood group: ${patient.blood_group ?? "unknown"}.
Known allergies: ${patient.allergies && patient.allergies.length ? patient.allergies.join(", ") : "none reported"}.
Current medications: ${
    patient.current_medications && patient.current_medications.length
      ? patient.current_medications.join(", ")
      : "none reported"
  }.
General notes: ${patient.notes ?? "none"}.
${
    doctorLocation && (doctorLocation.city || doctorLocation.country)
      ? `Consulting doctor practices in: ${[doctorLocation.city, doctorLocation.country].filter(Boolean).join(", ")}.\n`
      : ""
  }
Past diagnoses/prescriptions: ${
    pastPrescriptions.length
      ? pastPrescriptions
          .map((p) => `- ${p.diagnosis} (${new Date(p.created_at).toDateString()})`)
          .join("\n")
      : "none on record"
  }
Relevant history from past visits (retrieved by similarity to the current complaint, may span multiple doctors): ${
    relevantHistory.length
      ? relevantHistory.map((h) => `- (${new Date(h.created_at).toDateString()}) ${h.summary}`).join("\n")
      : "none found"
  }`;
}

// Recursively converts the lowercase JSON-Schema "type" values used above into the
// uppercase SchemaType strings Gemini's function-calling API expects.
export function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (schema && typeof schema === "object") {
    const obj = schema as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (key === "type" && typeof value === "string") {
        out[key] = value.toUpperCase();
      } else {
        out[key] = toGeminiSchema(value);
      }
    }
    return out;
  }
  return schema;
}
