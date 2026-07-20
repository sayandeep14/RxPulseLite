"use client";

import { useEffect, useRef, useState } from "react";

export type ResolvedLocation = {
  country: string | null;
  city: string | null;
  latitude: number;
  longitude: number;
  timezone: string | null;
  formatted_address: string;
};

type Prediction = { description: string; place_id: string };

export function LocationAutocomplete({
  initialValue,
  onResolved,
  placeholder,
}: {
  initialValue?: string;
  onResolved: (place: ResolvedLocation) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState(initialValue ?? "");
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sessionToken = useRef(crypto.randomUUID());

  useEffect(() => {
    if (!text.trim() || text === initialValue) {
      setPredictions([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/places/autocomplete?input=${encodeURIComponent(text)}&sessionToken=${sessionToken.current}`
        );
        const data = await res.json();
        if (res.ok) {
          setPredictions(data.predictions ?? []);
          setOpen(true);
          setError(null);
        } else if (res.status === 429) {
          // Worth surfacing — every other failure here is silently retried on the next
          // keystroke, but a rate limit won't clear until the caller waits.
          setError(data.error || "Too many location lookups — please wait a moment and try again.");
        }
      } catch {
        /* network errors are silently retried on the next keystroke */
      }
    }, 300);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  async function select(p: Prediction) {
    setBusy(true);
    setError(null);
    setOpen(false);
    try {
      const res = await fetch(
        `/api/places/resolve?placeId=${encodeURIComponent(p.place_id)}&sessionToken=${sessionToken.current}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not resolve that location");
      setText(p.description);
      onResolved(data.place);
      sessionToken.current = crypto.randomUUID();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative">
      <input
        className="input"
        placeholder={placeholder ?? "Start typing a city…"}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => predictions.length > 0 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {busy && <p className="text-xs text-slate-400 mt-1">Resolving…</p>}
      {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
      {open && predictions.length > 0 && (
        <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
          {predictions.map((p) => (
            <button
              key={p.place_id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(p)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 border-b border-slate-50 last:border-0"
            >
              {p.description}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
