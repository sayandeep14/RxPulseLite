"use client";

import { useState } from "react";
import { Field } from "@/components/Field";

export type PatientFormValues = {
  name: string;
  age: string;
  gender: string;
  notes: string;
  phone: string;
  email: string;
};

export function PatientForm({
  initialValues,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initialValues?: Partial<PatientFormValues>;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (values: {
    name: string;
    age?: number;
    gender?: string;
    notes?: string;
    phone?: string;
    email?: string;
  }) => void;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<PatientFormValues>({
    name: initialValues?.name ?? "",
    age: initialValues?.age ?? "",
    gender: initialValues?.gender ?? "",
    notes: initialValues?.notes ?? "",
    phone: initialValues?.phone ?? "",
    email: initialValues?.email ?? "",
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSubmit({
      name: form.name.trim(),
      age: form.age ? Number(form.age) : undefined,
      gender: form.gender || undefined,
      notes: form.notes || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Patient name">
        <input
          autoFocus
          className="input"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Ravi Kumar"
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Age">
          <input
            className="input"
            value={form.age}
            onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "") })}
            placeholder="34"
          />
        </Field>
        <Field label="Gender">
          <input
            className="input"
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            placeholder="Male / Female / Other"
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Phone" hint="Lets the patient verify their own QR-code prescription copy.">
          <input
            className="input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="+14155551234"
          />
        </Field>
        <Field label="Email">
          <input
            className="input"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="patient@example.com"
          />
        </Field>
      </div>
      <Field label="Notes" hint="Allergies, chronic conditions, anything worth flagging up front.">
        <textarea
          className="input"
          rows={3}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </Field>
      <div className="flex gap-2 pt-2">
        <button
          disabled={busy || !form.name.trim()}
          className="flex-1 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2.5"
        >
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 rounded-lg border border-slate-200 text-sm text-slate-600"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
