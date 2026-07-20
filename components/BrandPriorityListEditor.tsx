"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { suggestManufacturers } from "@/lib/api-client";
import type { BrandPriorityEntry } from "@/lib/types";

export function BrandPriorityListEditor({
  title,
  hint,
  initialPriorities,
  onSave,
  onRemove,
}: {
  title: string;
  hint?: string;
  initialPriorities: BrandPriorityEntry[];
  onSave: (priorities: BrandPriorityEntry[]) => Promise<void>;
  onRemove?: () => void;
}) {
  const [rows, setRows] = useState<BrandPriorityEntry[]>(
    initialPriorities.length > 0 ? initialPriorities : [{ manufacturer: "", priority: 1 }]
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [suggestQuery, setSuggestQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const datalistId = useId();

  useEffect(() => {
    if (suggestQuery.trim().length < 1) {
      setSuggestions([]);
      return;
    }
    const handle = setTimeout(() => {
      suggestManufacturers(suggestQuery)
        .then((d) => setSuggestions(d.suggestions))
        .catch(() => {
          /* suggestions are best-effort */
        });
    }, 250);
    return () => clearTimeout(handle);
  }, [suggestQuery]);

  function updateRow(i: number, patch: Partial<BrandPriorityEntry>) {
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
    if (patch.manufacturer !== undefined) setSuggestQuery(patch.manufacturer);
  }

  function removeRow(i: number) {
    setRows(rows.filter((_, idx) => idx !== i));
  }

  async function save() {
    setBusy(true);
    setSaved(false);
    try {
      const cleaned = rows.filter((r) => r.manufacturer.trim());
      await onSave(cleaned);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          {hint && <p className="text-xs text-slate-400 mt-0.5">{hint}</p>}
        </div>
        {onRemove && (
          <button onClick={onRemove} className="text-xs text-rose-600 hover:text-rose-700 font-medium">
            Remove list
          </button>
        )}
      </div>

      <datalist id={datalistId}>
        {suggestions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>

      <div className="mt-3 space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className="input flex-1"
              placeholder="Manufacturer, e.g. Cipla"
              value={row.manufacturer}
              onChange={(e) => updateRow(i, { manufacturer: e.target.value })}
              list={datalistId}
              autoComplete="off"
            />
            <input
              type="number"
              min={1}
              className="input w-20"
              value={row.priority}
              onChange={(e) => updateRow(i, { priority: Math.max(1, Number(e.target.value) || 1) })}
            />
            <button
              type="button"
              onClick={() => removeRow(i)}
              className="text-slate-400 hover:text-rose-600 text-sm px-1"
              aria-label="Remove row"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 mt-3">
        <button
          type="button"
          onClick={() => setRows([...rows, { manufacturer: "", priority: rows.length + 1 }])}
          className="text-xs text-teal-700 font-medium"
        >
          + Add manufacturer
        </button>
      </div>

      <div className="flex items-center gap-3 mt-4">
        <Button size="sm" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </Button>
        {saved && <span className="text-xs text-emerald-600">Saved.</span>}
      </div>
    </div>
  );
}
