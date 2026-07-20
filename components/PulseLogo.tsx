export function PulseLogo({ spinning = false, light = false }: { spinning?: boolean; light?: boolean }) {
  return (
    <div className={`flex items-center gap-2 ${light ? "text-white" : "text-teal-700"}`}>
      <svg
        className={spinning ? "animate-pulse" : ""}
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M3 12h4l2-7 4 14 2-7h6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-semibold text-lg tracking-tight">RxPulse</span>
    </div>
  );
}
