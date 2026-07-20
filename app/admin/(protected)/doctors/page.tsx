"use client";

import { useEffect, useState } from "react";
import { PageSpinner } from "@/components/Spinner";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Badge } from "@/components/Badge";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import {
  createAdminDoctor,
  deleteAdminDoctor,
  listAdminDoctors,
  updateAdminDoctor,
} from "@/lib/admin-api-client";
import type { Doctor } from "@/lib/types";

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Doctor | null>(null);
  const [editTarget, setEditTarget] = useState<Doctor | null>(null);

  function load() {
    listAdminDoctors(query || undefined)
      .then((d) => setDoctors(d.doctors))
      .catch((e) => setError((e as Error).message));
  }

  useEffect(() => {
    const handle = setTimeout(load, 250);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function toggleActive(doc: Doctor) {
    setBusyId(doc.id);
    setError(null);
    try {
      await updateAdminDoctor(doc.id, { is_active: !doc.is_active });
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function toggleApproved(doc: Doctor) {
    setBusyId(doc.id);
    setError(null);
    try {
      await updateAdminDoctor(doc.id, { is_approved: !doc.is_approved });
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
      await deleteAdminDoctor(deleteTarget.id);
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
          <h1 className="text-2xl font-semibold text-slate-800">Doctors</h1>
          <p className="text-slate-500 mt-1">Add, deactivate, or permanently remove doctor accounts.</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium rounded-lg px-4 py-2"
        >
          + Add doctor
        </button>
      </div>

      <input
        className="input mt-4"
        placeholder="Search by name, email, or specialty…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {doctors === null ? (
        <PageSpinner />
      ) : (
        <div className="mt-6 space-y-2">
          {doctors.length === 0 && <p className="text-sm text-slate-400">No doctors found.</p>}
          {doctors.map((d) => (
            <div key={d.id} className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{d.name}</p>
                  {!d.is_active && <Badge>Deactivated</Badge>}
                  {!d.is_approved && <Badge tone="amber">Pending approval</Badge>}
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {d.email} · {d.specialty}
                  {(d.city || d.country) ? ` · ${[d.city, d.country].filter(Boolean).join(", ")}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setEditTarget(d)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-800 border border-slate-200 rounded-lg px-3 py-1.5"
                >
                  Edit
                </button>
                <button
                  disabled={busyId === d.id}
                  onClick={() => toggleApproved(d)}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 border border-teal-200 rounded-lg px-3 py-1.5 disabled:opacity-50"
                >
                  {d.is_approved ? "Revoke approval" : "Approve"}
                </button>
                <button
                  disabled={busyId === d.id}
                  onClick={() => toggleActive(d)}
                  className="text-xs font-medium text-amber-700 hover:text-amber-800 border border-amber-200 rounded-lg px-3 py-1.5 disabled:opacity-50"
                >
                  {d.is_active ? "Deactivate" : "Activate"}
                </button>
                <button
                  onClick={() => setDeleteTarget(d)}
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
        <CreateDoctorModal
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
          }}
        />
      )}

      {editTarget && (
        <EditDoctorModal
          doctor={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            load();
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDeleteModal
          title="Permanently delete this doctor"
          confirmName={deleteTarget.name}
          warning="This deletes the doctor account and, per the current schema, cascades to permanently delete every patient record, consultation, and prescription tied to them. This cannot be undone — consider Deactivate instead if you're unsure."
          busy={busyId === deleteTarget.id}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

function CreateDoctorModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ email: "", password: "", pin: "", name: "", specialty: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await createAdminDoctor(form);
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
        <h2 className="text-sm font-semibold">Add a doctor</h2>
        <input required placeholder="Full name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input required placeholder="Specialty" className="input" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
        <input required type="email" placeholder="Email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input required type="password" placeholder="Password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <input
          required
          placeholder="4-digit e-sign PIN"
          maxLength={4}
          inputMode="numeric"
          className="input"
          value={form.pin}
          onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "") })}
        />
        {error && <p className="text-xs text-rose-600">{error}</p>}
        <div className="flex gap-2 pt-1">
          <button disabled={busy} className="flex-1 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2">
            {busy ? "Creating…" : "Create doctor"}
          </button>
          <button type="button" onClick={onClose} className="text-sm font-medium text-slate-500 hover:text-slate-700 px-3">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function EditDoctorModal({
  doctor,
  onClose,
  onSaved,
}: {
  doctor: Doctor;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: doctor.name,
    specialty: doctor.specialty,
    designation: doctor.designation ?? "",
    license_number: doctor.license_number ?? "",
    email: doctor.email,
    phone: doctor.phone ?? "",
    country: doctor.country ?? "",
    city: doctor.city ?? "",
    clinic_address: doctor.clinic_address ?? "",
  });
  const [latitude, setLatitude] = useState<number | null>(doctor.latitude);
  const [longitude, setLongitude] = useState<number | null>(doctor.longitude);
  const [timezone, setTimezone] = useState<string | null>(doctor.timezone);
  const [notify, setNotify] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await updateAdminDoctor(doctor.id, { ...form, latitude, longitude, timezone, notify });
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
        <h2 className="text-sm font-semibold">Edit doctor</h2>
        <input required placeholder="Full name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input required placeholder="Specialty" className="input" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
        <input placeholder="Designation" className="input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
        <input placeholder="Registration/license number" className="input" value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} />
        <input required type="email" placeholder="Email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input placeholder="Phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <div>
          <LocationAutocomplete
            initialValue={[form.city, form.country].filter(Boolean).join(", ")}
            placeholder="Start typing a city…"
            onResolved={(place) => {
              setForm({ ...form, country: place.country ?? "", city: place.city ?? "" });
              setLatitude(place.latitude);
              setLongitude(place.longitude);
              setTimezone(place.timezone);
            }}
          />
          {timezone && <p className="text-xs text-slate-400 mt-1">Time zone: {timezone}</p>}
        </div>
        <input placeholder="Clinic address" className="input" value={form.clinic_address} onChange={(e) => setForm({ ...form, clinic_address: e.target.value })} />

        <label className="flex items-center gap-2 text-xs text-slate-600 pt-1">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Notify doctor by email about this change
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
