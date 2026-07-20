export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "glow";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:ring-offset-2";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-teal-600 hover:bg-teal-700 text-white shadow-sm hover:shadow",
  secondary: "border border-slate-300 hover:border-slate-400 hover:bg-slate-50 text-slate-700",
  ghost: "text-slate-600 hover:bg-slate-100",
  danger: "text-rose-600 hover:bg-rose-50",
  glow: "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-[0_8px_30px_rgba(20,184,166,0.4)] hover:shadow-[0_10px_40px_rgba(20,184,166,0.6)]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "text-xs px-3 py-1.5",
  md: "text-sm px-4 py-2.5",
  lg: "text-base px-6 py-3.5",
};

export function buttonClasses(opts?: { variant?: ButtonVariant; size?: ButtonSize; className?: string }) {
  const { variant = "primary", size = "md", className = "" } = opts ?? {};
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}
