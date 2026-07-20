import type {
  Assessment,
  AiProvider,
  Consultation,
  Doctor,
  Education,
  Experience,
  GuestChatTurn,
  Medicine,
  Patient,
  PatientDetail,
  Prescription,
  AiTurn,
  PublicDoctor,
  Referral,
  PrescriptionShare,
  BrandOption,
  BrandPriorityEntry,
} from "@/lib/types";
import type { ModelOption } from "@/lib/ai-models";

class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || "Something went wrong");
  return data as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
const patch = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined });
const get = <T>(path: string) => request<T>(path);

// ---- auth ----

export const registerDoctor = (form: {
  email: string;
  password: string;
  pin: string;
  name: string;
  specialty: string;
  country?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
}) => post<{ doctor: Doctor }>("/auth/register", form);

export const loginDoctor = (form: { email: string; password: string }) =>
  post<{ doctor: Doctor }>("/auth/login", form);

export const logoutDoctor = () => post<{ ok: true }>("/auth/logout");

export const getCurrentDoctor = () => get<{ doctor: Doctor }>("/auth/me");

export const updateDoctorProfile = (form: {
  specialty?: string;
  preferred_provider?: AiProvider;
  preferred_model?: string;
  username?: string;
  bio?: string;
  designation?: string;
  skills?: string[];
  languages?: string[];
  license_number?: string;
  avatar_url?: string | null;
  country?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
  timezone?: string | null;
}) => patch<{ doctor: Doctor }>("/auth/me", form);

export type ProviderInfo = { id: AiProvider; label: string; configured: boolean; models: ModelOption[] };

export const listProviders = () => get<{ providers: ProviderInfo[] }>("/providers");

// ---- education ----

export const listEducation = () => get<{ education: Education[] }>("/education");

export const createEducation = (form: {
  degree: string;
  institution: string;
  start_year?: number;
  end_year?: number;
}) => post<{ education: Education }>("/education", form);

export const updateEducation = (
  id: number | string,
  form: { degree: string; institution: string; start_year?: number; end_year?: number }
) => patch<{ education: Education }>(`/education/${id}`, form);

export const deleteEducation = (id: number | string) => request<{ ok: true }>(`/education/${id}`, { method: "DELETE" });

// ---- experience ----

export const listExperience = () => get<{ experience: Experience[] }>("/experience");

export const createExperience = (form: {
  role: string;
  organization: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
  description?: string;
}) => post<{ experience: Experience }>("/experience", form);

export const updateExperience = (
  id: number | string,
  form: {
    role: string;
    organization: string;
    start_date?: string;
    end_date?: string;
    is_current?: boolean;
    description?: string;
  }
) => patch<{ experience: Experience }>(`/experience/${id}`, form);

export const deleteExperience = (id: number | string) =>
  request<{ ok: true }>(`/experience/${id}`, { method: "DELETE" });

// ---- contacts & verification ----

export type Contacts = {
  phone: string | null;
  phone_verified: boolean;
  contact_email: string | null;
  contact_email_verified: boolean;
  clinic_address: string | null;
};

export const getContacts = () => get<{ contacts: Contacts }>("/contacts");

export const updateContacts = (form: { phone?: string; contact_email?: string; clinic_address?: string }) =>
  patch<{ contacts: Contacts }>("/contacts", form);

export const sendPhoneOtp = () => post<{ ok: true; expiresInMinutes: number }>("/contacts/phone/send-otp");

export const verifyPhoneOtp = (code: string) =>
  post<{ ok: true }>("/contacts/phone/verify-otp", { code });

export const sendEmailVerificationLink = () =>
  post<{ ok: true; expiresInHours: number }>("/contacts/email/send-link");

export const verifyEmailToken = (token: string) =>
  get<{ ok: true; email: string }>(`/contacts/email/verify?token=${encodeURIComponent(token)}`);

// ---- patients ----

export const listPatients = () => get<{ patients: Patient[] }>("/patients");

export const createPatient = (form: {
  name: string;
  age?: number;
  gender?: string;
  notes?: string;
  phone?: string;
  email?: string;
}) => post<{ patient: Patient }>("/patients", form);

export const getPatient = (patientId: number | string) => get<PatientDetail>(`/patients/${patientId}`);

export const updatePatient = (
  patientId: number | string,
  form: { name: string; age?: number | null; gender?: string; notes?: string; phone?: string; email?: string }
) => patch<{ patient: Patient }>(`/patients/${patientId}`, form);

// ---- consultations ----

export const startConsultation = (
  patientId: number | string,
  initialComplaint: string,
  override?: { provider: AiProvider; model: string }
) =>
  post<{ consultation: Consultation; ai: AiTurn }>(`/patients/${patientId}/consultations`, {
    initialComplaint,
    provider: override?.provider,
    model: override?.model,
  });

export const getConsultation = (consultationId: number | string) =>
  get<{ consultation: Consultation }>(`/consultations/${consultationId}`);

export const sendConsultationAnswer = (consultationId: number | string, answer: string) =>
  post<{ consultation: Consultation; ai: AiTurn }>(`/consultations/${consultationId}/messages`, {
    answer,
  });

export const saveAssessmentDraft = (consultationId: number | string, assessment: Assessment) =>
  patch<{ consultation: Consultation }>(`/consultations/${consultationId}`, { assessment });

export const signConsultation = (
  consultationId: number | string,
  form: {
    diagnosis: string;
    medicines: Medicine[];
    tests: string[];
    advice: string;
    esignName: string;
    pin: string;
  }
) => post<{ prescription: Prescription }>(`/consultations/${consultationId}/sign`, form);

export const cosignConsultation = (
  consultationId: number | string,
  form: { esignName: string; pin: string; cosignNote?: string }
) => post<{ prescription: Prescription }>(`/consultations/${consultationId}/sign`, form);

// ---- appointments (patient-initiated consultations, doctor inbox) ----

export const listAppointments = () => get<{ appointments: Consultation[] }>("/appointments");

export const respondToAppointment = (consultationId: number | string, action: "accept" | "decline") =>
  post<{ consultation: Consultation }>(`/appointments/${consultationId}/respond`, { action });

// ---- doctor directory (for picking a referral target) ----

export const searchDoctors = (q?: string) =>
  get<{ doctors: PublicDoctor[] }>(`/doctors${q ? `?q=${encodeURIComponent(q)}` : ""}`);

// ---- referrals ----

export const referConsultation = (consultationId: number | string, doctorId: number | string, note?: string) =>
  post<{ referral: Referral }>(`/consultations/${consultationId}/refer`, { doctorId, note });

export const listReferrals = () => get<{ referrals: Referral[] }>("/referrals");

export const respondToReferral = (referralId: number | string, action: "accept" | "decline") =>
  post<{ referral: Referral }>(`/referrals/${referralId}/respond`, { action });

// ---- prescriptions ----

export const getPrescription = (prescriptionId: number | string) =>
  get<{ prescription: Prescription }>(`/prescriptions/${prescriptionId}`);

export const sharePrescription = (prescriptionId: number | string, email: string) =>
  post<{ ok: true; token: string }>(`/prescriptions/${prescriptionId}/share`, { email });

export const listPrescriptionShares = (prescriptionId: number | string) =>
  get<{ shares: PrescriptionShare[] }>(`/prescriptions/${prescriptionId}/shares`);

export const revokePrescriptionShare = (prescriptionId: number | string, shareId: number | string) =>
  request<{ ok: true }>(`/prescriptions/${prescriptionId}/shares/${shareId}`, { method: "DELETE" });

// ---- guest prescription view (patient-facing, QR-code entry) ----

export const checkRxShareLink = (token: string) =>
  get<{ ok: true; channels: { phone: boolean; email: boolean } }>(`/rx/${token}`);

export const sendRxGuestOtp = (token: string, channel: "phone" | "email", contact: string) =>
  post<{ ok: true; expiresInMinutes: number }>(`/rx/${token}/send-otp`, { channel, contact });

export const verifyRxGuestOtp = (token: string, channel: "phone" | "email", contact: string, code: string) =>
  post<{ ok: true }>(`/rx/${token}/verify-otp`, { channel, contact, code });

export const getRxGuestView = (token: string) =>
  get<{ prescription: Prescription; chat: GuestChatTurn[] }>(`/rx/${token}/view`);

// ---- shared prescription view (explicit email share, distinct from the QR/patient-contact flow) ----

export const checkSharedRxLink = (token: string) => get<{ ok: true }>(`/rx/shared/${token}`);

export const sendSharedRxOtp = (token: string, email: string) =>
  post<{ ok: true; expiresInMinutes: number }>(`/rx/shared/${token}/send-otp`, { email });

export const verifySharedRxOtp = (token: string, email: string, code: string) =>
  post<{ ok: true }>(`/rx/shared/${token}/verify-otp`, { email, code });

export const getSharedRxView = (token: string) =>
  get<{ prescription: Prescription; chat: GuestChatTurn[] }>(`/rx/shared/${token}/view`);

// ---- medicine brand lookup + doctor brand priorities ----

export const lookupMedicineBrands = (generic: string) =>
  get<{ drug_class: string; brands: BrandOption[] }>(`/medicines/brands?generic=${encodeURIComponent(generic)}`);

export const listBrandPriorityLists = () =>
  get<{ lists: { drug_class: string; priorities: BrandPriorityEntry[] }[] }>("/doctor-brand-priorities");

export const saveBrandPriorityList = (drugClass: string, priorities: BrandPriorityEntry[]) =>
  request<{ drug_class: string; priorities: BrandPriorityEntry[] }>("/doctor-brand-priorities", {
    method: "PUT",
    body: JSON.stringify({ drug_class: drugClass, priorities }),
  });

export const deleteBrandPriorityList = (drugClass: string) =>
  request<{ ok: true }>(`/doctor-brand-priorities?drug_class=${encodeURIComponent(drugClass)}`, {
    method: "DELETE",
  });

export const suggestManufacturers = (q: string) =>
  get<{ suggestions: string[] }>(`/manufacturers/suggest?q=${encodeURIComponent(q)}`);
