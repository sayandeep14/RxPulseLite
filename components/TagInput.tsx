"use client";

import { useState } from "react";

export function TagInput({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  function commit() {
    const trimmed = draft.trim();
    if (trimmed && !values.includes(trimmed)) {
      onChange([...values, trimmed]);
    }
    setDraft("");
  }

  function remove(tag: string) {
    onChange(values.filter((v) => v !== tag));
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border border-slate-300 rounded-lg px-2.5 py-2 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/15">
      {values.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1.5 bg-teal-50 text-teal-700 text-xs font-medium rounded-full pl-2.5 pr-1.5 py-1"
        >
          {tag}
          <button
            type="button"
            onClick={() => remove(tag)}
            className="w-3.5 h-3.5 flex items-center justify-center rounded-full hover:bg-teal-200/60"
          >
            ✕
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commit();
          } else if (e.key === "Backspace" && !draft && values.length > 0) {
            remove(values[values.length - 1]);
          }
        }}
        onBlur={commit}
        placeholder={values.length === 0 ? placeholder : ""}
        className="flex-1 min-w-[120px] text-sm outline-none py-0.5"
      />
    </div>
  );
}
