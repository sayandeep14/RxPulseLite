export function PulseLoader({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-teal-600">
      <svg width="72" height="32" viewBox="0 0 72 32" fill="none" aria-hidden>
        <path
          className="ecg-trace"
          d="M2 16h12l4-11 6 22 5-16 4 8h8l4-6 5 9 4-9h7"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label && <span className="text-sm text-slate-400">{label}</span>}
    </div>
  );
}

export function PageSpinner({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex-1 flex items-center justify-center py-24">
      <PulseLoader label={label} />
    </div>
  );
}
