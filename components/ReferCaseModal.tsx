"use client";

import { useEffect, useState } from "react";
import { searchDoctors, referConsultation } from "@/lib/api-client";
import type { PublicDoctor } from "@/lib/types";

export function ReferCaseModal({
  consultationId,
  onClose,
  onReferred,
}: {
  consultationId: number;
  onClose: () => void;
  onReferred: () => void;
}) {
  const [query, setQuery] = useState("");
  const [doctors, setDoctors] = useState<PublicDoctor[] | null>(null);
  const [selected, setSelected] = useState<PublicDoctor | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => {
      searchDoctors(query || undefined).then((d) => setDoctors(d.doctors));
    }, 250);
    return () => clearTimeout(handle);
  }, [query]);

  async function submit() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await referConsultation(consultationId, selected.id, note.trim() || undefined);
      setDone(true);
      onReferred();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6">
        {done ? (
          <>
            <p className="text-sm font-medium text-emerald-700">
              Referral sent to {selected?.name}.
            </p>
            <button
              onClick={onClose}
              className="mt-4 w-full bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium rounded-lg py-2"
            >
              Close
            </button>
          </>
        ) : (
          <>
            <h2 className="text-sm font-semibold">Refer this case</h2>
            <p className="text-xs text-slate-400 mt-1">
              The referred doctor will need to accept before they get access to this case.
            </p>

            {!selected ? (
              <>
                <input
                  autoFocus
                  className="input mt-4"
                  placeholder="Search by name or specialty…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <div className="mt-2 max-h-56 overflow-y-auto space-y-1">
                  {doctors === null && <p className="text-xs text-slate-400 py-2">Loading…</p>}
                  {doctors?.length === 0 && <p className="text-xs text-slate-400 py-2">No doctors found.</p>}
                  {doctors?.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setSelected(d)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 flex items-center gap-2"
                    >
                      <span className="w-7 h-7 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-xs font-semibold shrink-0">
                        {d.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <p className="text-sm font-medium truncate">{d.name}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {d.specialty}
                          {d.city ? ` · ${d.city}` : ""}
                        </p>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="mt-4 flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{selected.name}</p>
                    <p className="text-xs text-slate-400">{selected.specialty}</p>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-xs text-teal-700 font-medium">
                    Change
                  </button>
                </div>
                <textarea
                  className="input mt-3"
                  rows={3}
                  placeholder="Optional note for the referred doctor…"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                {error && <p className="text-xs text-rose-600 mt-2">{error}</p>}
                <div className="flex gap-2 mt-4">
                  <button
                    disabled={busy}
                    onClick={submit}
                    className="flex-1 bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2"
                  >
                    {busy ? "Sending…" : "Send referral"}
                  </button>
                  <button
                    onClick={onClose}
                    className="text-sm font-medium text-slate-500 hover:text-slate-700 px-3"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}

            {!selected && (
              <button onClick={onClose} className="mt-4 text-xs text-slate-400 hover:text-slate-600">
                Cancel
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
