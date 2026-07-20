import type {
  AiTurn,
  Consultation,
  HomeRemedyChat,
  PatientAccount,
  PublicDoctor,
  Prescription,
  PrescriptionShare,
} from "@/lib/types";

class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/patient${path}`, {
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
const del = <T>(path: string) => request<T>(path, { method: "DELETE" });

// ---- auth ----

export const registerPatient = (form: {
  email: string;
  password: string;
  name: string;
  dateOfBirth: string;
  gender: string;
  phone?: string;
  bloodGroup?: string;
  allergies?: string[];
  currentMedications?: string[];
  country?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
}) => post<{ patient: PatientAccount }>("/auth/register", form);

export const loginPatient = (form: { email: string; password: string }) =>
  post<{ patient: PatientAccount }>("/auth/login", form);

export const logoutPatient = () => post<{ ok: true }>("/auth/logout");

export const getCurrentPatient = () => get<{ patient: PatientAccount }>("/auth/me");

export const updatePatientProfile = (form: {
  name?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  allergies?: string[];
  currentMedications?: string[];
  country?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
}) => patch<{ patient: PatientAccount }>("/auth/me", form);

// ---- doctor directory ----

export const listPublicDoctors = (params?: { q?: string; nearMeOnly?: boolean }) => {
  const usp = new URLSearchParams();
  if (params?.q) usp.set("q", params.q);
  if (params?.nearMeOnly) usp.set("nearMe", "1");
  const qs = usp.toString();
  return get<{ doctors: PublicDoctor[] }>(`/doctors${qs ? `?${qs}` : ""}`);
};

export const getPublicDoctor = (doctorId: number | string) => get<{ doctor: PublicDoctor }>(`/doctors/${doctorId}`);

// ---- appointments ----

export const listMyAppointments = () => get<{ appointments: Consultation[] }>("/appointments");

export const getMyAppointment = (id: number | string) => get<{ consultation: Consultation }>(`/appointments/${id}`);

export const bookAppointment = (form: { doctorId: number | string; preferredTime?: string; initialComplaint: string }) =>
  post<{ consultation: Consultation; ai: AiTurn }>("/appointments", form);

export const sendAppointmentAnswer = (id: number | string, answer: string) =>
  post<{ consultation: Consultation; ai: AiTurn }>(`/appointments/${id}/messages`, { answer });

// ---- prescriptions ----

export const getMyPrescription = (id: number | string) => get<{ prescription: Prescription }>(`/prescriptions/${id}`);

export const shareMyPrescription = (id: number | string, email: string) =>
  post<{ ok: true; token: string }>(`/prescriptions/${id}/share`, { email });

export const listMyPrescriptionShares = (id: number | string) =>
  get<{ shares: PrescriptionShare[] }>(`/prescriptions/${id}/shares`);

export const revokeMyPrescriptionShare = (id: number | string, shareId: number | string) =>
  del<{ ok: true }>(`/prescriptions/${id}/shares/${shareId}`);

// ---- home remedies ----

export const getRemedyChat = () => get<{ chat: HomeRemedyChat }>("/remedies");

export const sendRemedyMessage = (message: string) => post<{ chat: HomeRemedyChat }>("/remedies", { message });
