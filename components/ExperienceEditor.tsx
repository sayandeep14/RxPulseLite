"use client";

import { useEffect, useState } from "react";
import {
  createExperience,
  deleteExperience,
  listExperience,
  updateExperience,
} from "@/lib/api-client";
import type { Experience } from "@/lib/types";

type FormState = {
  role: string;
  organization: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
};
const emptyForm: FormState = {
  role: "",
  organization: "",
  start_date: "",
  end_date: "",
  is_current: false,
  description: "",
};

export function ExperienceEditor() {
  const [items, setItems] = useState<Experience[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listExperience().then((d) => setItems(d.experience));
  }, []);

  function startEdit(e: Experience) {
    setEditingId(e.id);
    setAdding(false);
    setForm({
      role: e.role,
      organization: e.organization,
      start_date: e.start_date ?? "",
      end_date: e.end_date ?? "",
      is_current: e.is_current,
      description: e.description ?? "",
    });
  }

  function cancel() {
    setAdding(false);
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  async function save() {
    if (!form.role.trim() || !form.organization.trim()) {
      setError("Role and organization are required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        role: form.role.trim(),
        organization: form.organization.trim(),
        start_date: form.start_date || undefined,
        end_date: form.end_date || undefined,
        is_current: form.is_current,
        description: form.description || undefined,
      };
      if (editingId) {
        const d = await updateExperience(editingId, payload);
        setItems((prev) => (prev ?? []).map((e) => (e.id === editingId ? d.experience : e)));
      } else {
        const d = await createExperience(payload);
        setItems((prev) => [d.experience, ...(prev ?? [])]);
      }
      cancel();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    setItems((prev) => (prev ?? []).filter((e) => e.id !== id));
    try {
      await deleteExperience(id);
    } catch {
      listExperience().then((d) => setItems(d.experience));
    }
  }

  const showForm = adding || editingId !== null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-800">Experience</h3>
        {!showForm && (
          <button
            onClick={() => {
              setAdding(true);
              setForm(emptyForm);
            }}
            className="text-xs text-teal-700 font-medium hover:text-teal-800"
          >
            + Add experience
          </button>
        )}
      </div>

      {items === null && <p className="text-sm text-slate-400">Loading…</p>}
      {items !== null && items.length === 0 && !showForm && (
        <p className="text-sm text-slate-400">No experience added yet.</p>
      )}

      <div className="space-y-2">
        {items?.map((e) =>
          editingId === e.id ? null : (
            <div
              key={e.id}
              className="flex items-start justify-between gap-3 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">{e.role}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {e.organization}
                  <span className="text-slate-400">
                    {" · "}
                    {e.start_date || ""}
                    {e.start_date && (e.end_date || e.is_current) ? " – " : ""}
                    {e.is_current ? "Present" : e.end_date ?? ""}
                  </span>
                </p>
                {e.description && <p className="text-xs text-slate-500 mt-1.5">{e.description}</p>}
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => startEdit(e)} className="text-xs text-slate-500 hover:text-teal-700">
                  Edit
                </button>
                <button onClick={() => remove(e.id)} className="text-xs text-slate-400 hover:text-rose-600">
                  Remove
                </button>
              </div>
            </div>
          )
        )}
      </div>

      {showForm && (
        <div className="mt-3 bg-white border border-teal-200 rounded-xl p-4 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              className="input"
              placeholder="Role, e.g. Senior Resident"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            />
            <input
              className="input"
              placeholder="Organization"
              value={form.organization}
              onChange={(e) => setForm({ ...form, organization: e.target.value })}
            />
            <input
              className="input"
              placeholder="Start (e.g. Jan 2020)"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
            <input
              className="input disabled:bg-slate-50 disabled:text-slate-400"
              placeholder="End (e.g. Dec 2022)"
              disabled={form.is_current}
              value={form.is_current ? "" : form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={form.is_current}
              onChange={(e) => setForm({ ...form, is_current: e.target.checked, end_date: "" })}
              className="accent-teal-600"
            />
            I currently work here
          </label>
          <textarea
            className="input"
            rows={2}
            placeholder="Description (optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="flex gap-2">
            <button
              disabled={busy}
              onClick={save}
              className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-4 py-1.5"
            >
              {busy ? "Saving…" : "Save"}
            </button>
            <button onClick={cancel} className="text-sm text-slate-500 px-3">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
