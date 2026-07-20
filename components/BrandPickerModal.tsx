"use client";

import { useEffect, useState } from "react";
import { lookupMedicineBrands } from "@/lib/api-client";
import type { BrandOption } from "@/lib/types";

export function BrandPickerModal({
  genericName,
  currentBrand,
  onSelect,
  onClose,
}: {
  genericName: string;
  currentBrand: { brand_name?: string; brand_manufacturer?: string } | null;
  onSelect: (brand: BrandOption | null) => void;
  onClose: () => void;
}) {
  const [brands, setBrands] = useState<BrandOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    lookupMedicineBrands(genericName)
      .then((d) => setBrands(d.brands))
      .catch((e) => setError((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genericName]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 max-h-[85vh] flex flex-col">
        <h2 className="text-sm font-semibold">Branded equivalents</h2>
        <p className="text-xs text-slate-400 mt-1">
          Generic: <span className="font-medium text-slate-600">{genericName || "—"}</span>
        </p>

        <div className="flex-1 overflow-y-auto mt-3 -mx-1 px-1">
          {error && <p className="text-sm text-rose-600 py-4">{error}</p>}
          {!error && brands === null && <p className="text-sm text-slate-400 py-4">Looking up brands…</p>}
          {!error && brands !== null && brands.length === 0 && (
            <p className="text-sm text-slate-400 py-4">
              No brand suggestions available for this medicine. You can continue with the generic name.
            </p>
          )}
          {!error && brands !== null && brands.length > 0 && (
            <div className="space-y-1.5">
              {brands.map((b) => {
                const selected =
                  currentBrand?.brand_name === b.brand_name && currentBrand?.brand_manufacturer === b.manufacturer;
                return (
                  <button
                    key={`${b.brand_name}-${b.manufacturer}`}
                    onClick={() => onSelect(b)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors ${
                      selected
                        ? "bg-teal-50 border-teal-400"
                        : "bg-white border-slate-200 hover:border-teal-300"
                    }`}
                  >
                    <p className="text-sm font-medium text-slate-800">{b.brand_name}</p>
                    <p className="text-xs text-slate-400">{b.manufacturer}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-[0.65rem] text-slate-400 mt-3 pt-3 border-t border-slate-100 leading-relaxed">
          AI-suggested brand list — please verify availability and accuracy before prescribing.
        </p>

        <div className="flex gap-2 mt-3">
          {currentBrand?.brand_name && (
            <button
              onClick={() => onSelect(null)}
              className="text-sm font-medium text-slate-500 hover:text-slate-700 px-3 py-2"
            >
              Clear selection
            </button>
          )}
          <button
            onClick={onClose}
            className="ml-auto text-sm font-medium bg-slate-800 hover:bg-slate-900 text-white rounded-lg px-4 py-2"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
