"use client";

import { TIER_LABELS } from "@/lib/ai-models";
import type { ProviderInfo } from "@/lib/api-client";
import type { AiProvider } from "@/lib/types";

const TIER_TONE: Record<string, string> = {
  fast: "bg-slate-100 text-slate-600",
  balanced: "bg-teal-100 text-teal-700",
  deep: "bg-amber-100 text-amber-700",
};

export function ModelPicker({
  providers,
  provider,
  model,
  onChange,
  compact,
}: {
  providers: ProviderInfo[];
  provider: AiProvider;
  model: string;
  onChange: (provider: AiProvider, model: string) => void;
  compact?: boolean;
}) {
  const activeProvider = providers.find((p) => p.id === provider) ?? providers[0];

  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div className="flex flex-wrap gap-2">
        {providers.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={!p.configured}
            onClick={() => {
              const balanced = p.models.find((m) => m.tier === "balanced") ?? p.models[0];
              onChange(p.id, balanced.id);
            }}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              activeProvider?.id === p.id
                ? "border-teal-500 bg-teal-50 text-teal-800 font-medium"
                : "border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            {p.label}
            {!p.configured && <span className="ml-1.5 text-xs text-slate-400">(not configured)</span>}
          </button>
        ))}
      </div>

      {activeProvider?.configured && (
        <div className="space-y-1.5">
          {activeProvider.models.map((m) => (
            <label
              key={m.id}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 cursor-pointer transition-colors ${
                model === m.id ? "border-teal-500 bg-teal-50" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <input
                  type="radio"
                  name="model"
                  checked={model === m.id}
                  onChange={() => onChange(activeProvider.id, m.id)}
                  className="accent-teal-600 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{m.label}</p>
                  {!compact && <p className="text-xs text-slate-400 truncate">{m.description}</p>}
                </div>
              </div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${TIER_TONE[m.tier]}`}>
                {TIER_LABELS[m.tier]}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
