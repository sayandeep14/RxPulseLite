import type { Doctor, PatientAccount } from "@/lib/types";

class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin${path}`, {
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

export const loginAdmin = (username: string, password: string) =>
  post<{ admin: { username: string } }>("/auth/login", { username, password });

export const logoutAdmin = () => post<{ ok: true }>("/auth/logout");

export const getCurrentAdmin = () => get<{ admin: { username: string } }>("/auth/me");

// ---- stats ----

export type AdminStats = {
  doctors: number;
  activeDoctors: number;
  patients: number;
  activePatients: number;
  consultations: number;
  prescriptions: number;
};

export const getAdminStats = () => get<{ stats: AdminStats }>("/stats");

// ---- doctors ----

export const listAdminDoctors = (q?: string) =>
  get<{ doctors: Doctor[] }>(`/doctors${q ? `?q=${encodeURIComponent(q)}` : ""}`);

export const createAdminDoctor = (form: { email: string; password: string; pin: string; name: string; specialty?: string }) =>
  post<{ doctor: Doctor }>("/doctors", form);

export const updateAdminDoctor = (
  id: number | string,
  form: {
    name?: string;
    specialty?: string;
    designation?: string;
    license_number?: string;
    email?: string;
    phone?: string;
    country?: string;
    city?: string;
    latitude?: number | null;
    longitude?: number | null;
    timezone?: string | null;
    clinic_address?: string;
    is_active?: boolean;
    is_approved?: boolean;
    notify?: boolean;
  }
) => patch<{ doctor: Doctor }>(`/doctors/${id}`, form);

export const deleteAdminDoctor = (id: number | string) => del<{ ok: true }>(`/doctors/${id}`);

// ---- patients ----

export const listAdminPatients = (q?: string) =>
  get<{ patients: PatientAccount[] }>(`/patients${q ? `?q=${encodeURIComponent(q)}` : ""}`);

export const createAdminPatient = (form: { email: string; password: string; name: string; dateOfBirth?: string; gender?: string }) =>
  post<{ patient: PatientAccount }>("/patients", form);

export const updateAdminPatient = (
  id: number | string,
  form: {
    name?: string;
    email?: string;
    phone?: string;
    gender?: string;
    dateOfBirth?: string;
    bloodGroup?: string;
    country?: string;
    city?: string;
    latitude?: number | null;
    longitude?: number | null;
    is_active?: boolean;
    is_approved?: boolean;
    notify?: boolean;
  }
) => patch<{ patient: PatientAccount }>(`/patients/${id}`, form);

export const deleteAdminPatient = (id: number | string) => del<{ ok: true }>(`/patients/${id}`);

// ---- read-only clinical views ----

export type AdminConsultation = {
  id: number;
  status: string;
  initiated_by: "doctor" | "patient";
  appointment_status: string | null;
  created_at: string;
  updated_at: string;
  patient_name: string;
  doctor_name: string;
  doctor_specialty: string;
  prescription_id: number | null;
};

export const listAdminConsultations = () => get<{ consultations: AdminConsultation[] }>("/consultations");

export type AdminPrescription = {
  id: number;
  diagnosis: string;
  created_at: string;
  patient_name: string;
  doctor_name: string;
  doctor_specialty: string;
};

export const listAdminPrescriptions = () => get<{ prescriptions: AdminPrescription[] }>("/prescriptions");

// ---- manufacturer canonicalization ----

export type AdminManufacturer = {
  id: number;
  canonical_name: string;
  aliases: { id: number; alias: string }[];
};

export const listManufacturers = () => get<{ manufacturers: AdminManufacturer[] }>("/manufacturers");

export const createManufacturer = (canonicalName: string, aliases?: string[]) =>
  post<{ manufacturer: { id: number; canonical_name: string } }>("/manufacturers", {
    canonical_name: canonicalName,
    aliases,
  });

export const addManufacturerAlias = (manufacturerId: number, alias: string) =>
  post<{ alias: { id: number; alias_display: string } }>(`/manufacturers/${manufacturerId}/aliases`, { alias });

export const deleteManufacturerAlias = (aliasId: number) =>
  del<{ ok: true }>(`/manufacturers/alias/${aliasId}`);

export const deleteManufacturer = (manufacturerId: number) => del<{ ok: true }>(`/manufacturers/${manufacturerId}`);

export const mergeManufacturerInto = (sourceId: number, targetId: number) =>
  post<{ ok: true }>(`/manufacturers/${sourceId}/merge-into`, { targetId });

// ---- bulk medicine seeding ----

export const seedCommonMedicines = () =>
  post<{ seeded: number; skipped: number; failed: number; total: number }>("/medicines/seed");
