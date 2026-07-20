export type AiProvider = "anthropic" | "openai" | "gemini";

export type Doctor = {
  id: number;
  email: string;
  name: string;
  specialty: string;
  preferred_provider: AiProvider;
  preferred_model: string;
  username: string | null;
  username_changed_at: string | null;
  bio: string | null;
  designation: string | null;
  skills: string[];
  languages: string[];
  license_number: string | null;
  avatar_url: string | null;
  phone: string | null;
  phone_verified: boolean;
  contact_email: string | null;
  contact_email_verified: boolean;
  clinic_address: string | null;
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  is_active: boolean;
  is_approved: boolean;
};

export type PatientAccount = {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  age: number | null;
  gender: string | null;
  date_of_birth: string | null;
  blood_group: string | null;
  allergies: string[];
  current_medications: string[];
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  is_approved: boolean;
};

// Public-facing doctor profile shown in the patient directory — never includes
// login email, personal phone, or AI provider preferences.
export type PublicDoctor = {
  id: number;
  name: string;
  specialty: string;
  designation: string | null;
  bio: string | null;
  skills: string[];
  languages: string[];
  license_number: string | null;
  avatar_url: string | null;
  clinic_address: string | null;
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
  distance_km?: number;
  education?: Education[];
  experience?: Experience[];
};

export type Education = {
  id: number;
  doctor_id: number;
  degree: string;
  institution: string;
  start_year: number | null;
  end_year: number | null;
  created_at: string;
};

export type Experience = {
  id: number;
  doctor_id: number;
  role: string;
  organization: string;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  created_at: string;
};

export type Patient = {
  id: number;
  doctor_id: number;
  name: string;
  age: number | null;
  gender: string | null;
  notes: string | null;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  blood_group: string | null;
  allergies: string[];
  current_medications: string[];
  country: string | null;
  city: string | null;
  patient_account_id?: number | null;
  consultation_count?: number;
  created_at: string;
};

export type Medicine = {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  // Optional doctor-picked branded equivalent — purely an annotation alongside the generic
  // dosage/frequency/duration above, never overrides them.
  brand_name?: string;
  brand_manufacturer?: string;
};

export type BrandOption = { brand_name: string; manufacturer: string };

export type BrandLookupResult = { drug_class: string; brands: BrandOption[] };

export type BrandPriorityEntry = { manufacturer: string; priority: number };

export type Assessment = {
  summary?: string;
  most_likely_diagnosis?: string;
  differential_diagnoses?: string[];
  confidence?: "low" | "moderate" | "high";
  recommended_tests?: string[];
  suggested_medicines?: Medicine[];
  advice?: string;
  red_flags?: string[];
};

export type QuestionType = "text" | "single_choice" | "multi_choice" | "scale";

export type AiTurn = {
  ready: boolean;
  question?: string;
  question_type?: QuestionType;
  options?: string[]; // for single_choice / multi_choice
  scale_min?: number; // for scale, defaults to 1
  scale_max?: number; // for scale, defaults to 10
  scale_min_label?: string; // e.g. "No pain"
  scale_max_label?: string; // e.g. "Worst pain imaginable"
  thinking_note?: string;
  assessment?: Assessment;
};

// `author` is only set for doctor-typed messages once a case has more than one doctor with
// access (e.g. "Dr. Jane Doe (referred)") — absent for patient answers and for the common
// single-doctor case, so old stored messages remain valid without a migration.
export type ChatMessage = { role: "user" | "assistant"; content: string; author?: string };

export type HomeRemedyChat = {
  id: number;
  patient_account_id: number;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
};

export type ConsultationStatus = "in_progress" | "ready_for_review" | "completed";
export type AppointmentStatus = "pending" | "accepted" | "declined";

export type Consultation = {
  id: number;
  patient_id: number;
  doctor_id: number;
  status: ConsultationStatus;
  messages: ChatMessage[];
  assessment: Assessment | null;
  created_at: string;
  updated_at: string;
  patient_name?: string;
  prescription_id?: number | null;
  ai_provider?: AiProvider | null;
  ai_model?: string | null;
  initiated_by: "doctor" | "patient";
  appointment_status: AppointmentStatus | null;
  preferred_time: string | null;
  patient_account_id: number | null;
  doctor_name?: string;
  doctor_specialty?: string;
  // Computed server-side, not stored — whether the requesting doctor is the original
  // (primary) doctor on this case or was brought in via an accepted referral.
  viewer_role?: "primary" | "referred";
};

export type ReferralStatus = "pending" | "accepted" | "declined";

export type Referral = {
  id: number;
  consultation_id: number;
  referred_doctor_id: number;
  referred_by_doctor_id: number;
  note: string | null;
  status: ReferralStatus;
  created_at: string;
  responded_at: string | null;
  patient_name?: string;
  doctor_specialty?: string;
  referred_by_name?: string;
  referred_by_specialty?: string;
};

export type PrescriptionCosign = {
  id: number;
  prescription_id: number;
  doctor_id: number;
  esign_name: string;
  note: string | null;
  created_at: string;
  doctor_name?: string;
  doctor_specialty?: string;
};

export type CareTeamMember = {
  doctor_id: number;
  name: string;
  specialty: string;
  role: "primary" | "referred" | "cosigner";
};

export type PrescriptionShare = {
  id: number;
  prescription_id: number;
  shared_email: string;
  shared_by_type: "doctor" | "patient";
  revoked_at: string | null;
  created_at: string;
};

export type SymptomsSummary = {
  presenting_complaint: string;
  reported_details: string[];
};

export type Prescription = {
  id: number;
  consultation_id: number;
  patient_id: number;
  doctor_id: number;
  diagnosis: string;
  medicines: Medicine[];
  tests: string[];
  advice: string | null;
  esign_name: string;
  share_token: string | null;
  created_at: string;
  patient_name: string;
  patient_age: number | null;
  patient_gender: string | null;
  patient_phone: string | null;
  patient_email: string | null;
  doctor_name: string;
  doctor_specialty: string;
  symptoms?: SymptomsSummary;
  cosigns?: PrescriptionCosign[];
  care_team?: CareTeamMember[];
};

// Guest-facing chat turn: the doctor's internal AI reasoning ("thinking_note") is
// stripped out — patients only see the question asked and the answer given.
export type GuestChatTurn =
  | { role: "user"; content: string }
  | { role: "assistant"; question: string };

export type PatientDetail = {
  patient: Patient;
  consultations: Consultation[];
  prescriptions: Prescription[];
};
