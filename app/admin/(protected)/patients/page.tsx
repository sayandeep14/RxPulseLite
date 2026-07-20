"use client";

import { useEffect, useState } from "react";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Badge } from "@/components/Badge";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import {
  createAdminPatient,
  deleteAdminPatient,
  listAdminPatients,
  updateAdminPatient,
} from "@/lib/admin-api-client";
import { BLOOD_GROUPS, GENDER_OPTIONS } from "@/lib/patient-options";
import type { PatientAccount } from "@/lib/types";

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState<PatientAccount[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PatientAccount | null>(null);
  const [editTarget, setEditTarget] = useState<PatientAccount | null>(null);

  function load() {
    listAdminPatients(query || undefined)
      .then((d) => setPatients(d.patients))
      .catch((e) => setError((e as Error).message));
  }

  useEffect(() => {
    const handle = setTimeout(load, 250);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function toggleActive(p: PatientAccount) {
    setBusyId(p.id);
    setError(null);
    try {
      await updateAdminPatient(p.id, { is_active: !p.is_active });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleApproved(p: PatientAccount) {
    setBusyId(p.id);
    setError(null);
    try {
      await updateAdminPatient(p.id, { is_approved: !p.is_approved });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteAdminPatient(deleteTarget.id);
      setDeleteTarget(null);
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Patients</h1>
          <p className="text-slate-500 mt-1">Add, deactivate, or permanently remove patient accounts.</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg px-4 py-2"
        >
          + Add patient
        </button>
      </div>

      <input
        className="input mt-4"
        placeholder="Search by name or email…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {patients === null ? (
        <PageSpinner />
      ) : (
        <div className="mt-6 space-y-2">
          {patients.length === 0 && <p className="text-sm text-slate-400">No patients found.</p>}
          {patients.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{p.name}</p>
                  {!p.is_active && <Badge>Deactivated</Badge>}
                  {!p.is_approved && <Badge tone="amber">Pending approval</Badge>}
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {p.email}
                  {p.age ? ` · ${p.age}y` : ""} {p.gender ?? ""}
                  {(p.city || p.country) ? ` · ${[p.city, p.country].filter(Boolean).join(", ")}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setEditTarget(p)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-800 border border-slate-200 rounded-lg px-3 py-1.5"
                >
                  Edit
                </button>
                <button
                  disabled={busyId === p.id}
                  onClick={() => toggleApproved(p)}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 border border-teal-200 rounded-lg px-3 py-1.5 disabled:opacity-50"
                >
                  {p.is_approved ? "Revoke approval" : "Approve"}
                </button>
                <button
                  disabled={busyId === p.id}
                  onClick={() => toggleActive(p)}
                  className="text-xs font-medium text-amber-700 hover:text-amber-800 border border-amber-200 rounded-lg px-3 py-1.5 disabled:opacity-50"
                >
                  {p.is_active ? "Deactivate" : "Activate"}
                </button>
                <button
                  onClick={() => setDeleteTarget(p)}
                  className="text-xs font-medium text-rose-600 hover:text-rose-700 border border-rose-200 rounded-lg px-3 py-1.5"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {creating && (
        <CreatePatientModal
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
          }}
        />
      )}

      {editTarget && (
        <EditPatientModal
          patient={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            load();
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          title="Permanently delete this patient"
          confirmName={deleteTarget.name}
          warning="This deletes the patient's login account. Their past consultations and prescriptions with doctors stay on record (unlinked from any account), but they'll lose access to view/share them. This cannot be undone — consider Deactivate instead if you're unsure."
          busy={busyId === deleteTarget.id}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

function CreatePatientModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ email: "", password: "", name: "", dateOfBirth: "", gender: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await createAdminPatient(form);
      onCreated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 space-y-3">
        <h2 className="text-sm font-semibold">Add a patient</h2>
        <input required placeholder="Full name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input required type="email" placeholder="Email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input required type="password" placeholder="Password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <input
          type="date"
          className="input"
          value={form.dateOfBirth}
          onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
        />
        <input placeholder="Gender" className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} />
        {error && <p className="text-xs text-rose-600">{error}</p>}
        <div className="flex gap-2 pt-1">
          <button disabled={busy} className="flex-1 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2">
            {busy ? "Creating…" : "Create patient"}
          </button>
          <button type="button" onClick={onClose} className="text-sm font-medium text-slate-500 hover:text-slate-700 px-3">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function EditPatientModal({
  patient,
  onClose,
  onSaved,
}: {
  patient: PatientAccount;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: patient.name,
    email: patient.email,
    phone: patient.phone ?? "",
    gender: patient.gender ?? "",
    dateOfBirth: patient.date_of_birth?.slice(0, 10) ?? "",
    bloodGroup: patient.blood_group ?? "",
    country: patient.country ?? "",
    city: patient.city ?? "",
  });
  const [latitude, setLatitude] = useState<number | null>(patient.latitude);
  const [longitude, setLongitude] = useState<number | null>(patient.longitude);
  const [notify, setNotify] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await updateAdminPatient(patient.id, { ...form, latitude, longitude, notify });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 space-y-3 max-h-[90vh] overflow-y-auto">
        <h2 className="text-sm font-semibold">Edit patient</h2>
        <input required placeholder="Full name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input required type="email" placeholder="Email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            className="input"
            value={form.dateOfBirth}
            onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
          />
          <select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
            <option value="">Gender…</option>
            {GENDER_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <select className="input" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
          <option value="">Blood group…</option>
          {BLOOD_GROUPS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <LocationAutocomplete
          initialValue={[form.city, form.country].filter(Boolean).join(", ")}
          placeholder="Start typing a city…"
          onResolved={(place) => {
            setForm({ ...form, country: place.country ?? "", city: place.city ?? "" });
            setLatitude(place.latitude);
            setLongitude(place.longitude);
          }}
        />

        <label className="flex items-center gap-2 text-xs text-slate-600 pt-1">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Notify patient by email about this change
        </label>

        {error && <p className="text-xs text-rose-600">{error}</p>}
        <div className="flex gap-2 pt-1">
          <button disabled={busy} className="flex-1 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2">
            {busy ? "Saving…" : "Save changes"}
          </button>
          <button type="button" onClick={onClose} className="text-sm font-medium text-slate-500 hover:text-slate-700 px-3">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
