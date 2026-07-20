"use client";

import { useEffect, useState } from "react";
import {
  createEducation,
  deleteEducation,
  listEducation,
  updateEducation,
} from "@/lib/api-client";
import type { Education } from "@/lib/types";

type FormState = { degree: string; institution: string; start_year: string; end_year: string };
const emptyForm: FormState = { degree: "", institution: "", start_year: "", end_year: "" };

export function EducationEditor() {
  const [items, setItems] = useState<Education[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listEducation().then((d) => setItems(d.education));
  }, []);

  function startEdit(e: Education) {
    setEditingId(e.id);
    setAdding(false);
    setForm({
      degree: e.degree,
      institution: e.institution,
      start_year: e.start_year ? String(e.start_year) : "",
      end_year: e.end_year ? String(e.end_year) : "",
    });
  }

  function cancel() {
    setAdding(false);
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  async function save() {
    if (!form.degree.trim() || !form.institution.trim()) {
      setError("Degree and institution are required.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        degree: form.degree.trim(),
        institution: form.institution.trim(),
        start_year: form.start_year ? Number(form.start_year) : undefined,
        end_year: form.end_year ? Number(form.end_year) : undefined,
      };
      if (editingId) {
        const d = await updateEducation(editingId, payload);
        setItems((prev) => (prev ?? []).map((e) => (e.id === editingId ? d.education : e)));
      } else {
        const d = await createEducation(payload);
        setItems((prev) => [d.education, ...(prev ?? [])]);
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
      await deleteEducation(id);
    } catch {
      listEducation().then((d) => setItems(d.education));
    }
  }

  const showForm = adding || editingId !== null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-800">Education</h3>
        {!showForm && (
          <button
            onClick={() => {
              setAdding(true);
              setForm(emptyForm);
            }}
            className="text-xs text-teal-700 font-medium hover:text-teal-800"
          >
            + Add education
          </button>
        )}
      </div>

      {items === null && <p className="text-sm text-slate-400">Loading…</p>}
      {items !== null && items.length === 0 && !showForm && (
        <p className="text-sm text-slate-400">No education added yet.</p>
      )}

      <div className="space-y-2">
        {items?.map((e) =>
          editingId === e.id ? null : (
            <div
              key={e.id}
              className="flex items-start justify-between gap-3 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">{e.degree}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {e.institution}
                  {(e.start_year || e.end_year) && (
                    <span className="text-slate-400">
                      {" · "}
                      {e.start_year ?? ""}
                      {e.start_year && e.end_year ? "–" : ""}
                      {e.end_year ?? (e.start_year ? "Present" : "")}
                    </span>
                  )}
                </p>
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
              placeholder="Degree, e.g. MBBS"
              value={form.degree}
              onChange={(e) => setForm({ ...form, degree: e.target.value })}
            />
            <input
              className="input"
              placeholder="Institution"
              value={form.institution}
              onChange={(e) => setForm({ ...form, institution: e.target.value })}
            />
            <input
              className="input"
              placeholder="Start year"
              inputMode="numeric"
              value={form.start_year}
              onChange={(e) => setForm({ ...form, start_year: e.target.value.replace(/\D/g, "") })}
            />
            <input
              className="input"
              placeholder="End year (blank if ongoing)"
              inputMode="numeric"
              value={form.end_year}
              onChange={(e) => setForm({ ...form, end_year: e.target.value.replace(/\D/g, "") })}
            />
          </div>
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
