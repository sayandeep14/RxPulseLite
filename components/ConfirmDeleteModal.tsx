"use client";

import { useState } from "react";

export function ConfirmDeleteModal({
  title,
  confirmName,
  warning,
  busy,
  onConfirm,
  onCancel,
}: {
  title: string;
  confirmName: string;
  warning: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [typed, setTyped] = useState("");
  const matches = typed.trim() === confirmName;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6">
        <h2 className="text-sm font-semibold text-rose-700">{title}</h2>
        <p className="text-xs text-slate-500 mt-2">{warning}</p>
        <p className="text-xs text-slate-500 mt-3">
          Type <span className="font-semibold text-slate-700">{confirmName}</span> to confirm.
        </p>
        <input
          autoFocus
          className="input mt-2"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
        <div className="flex gap-2 mt-4">
          <button
            disabled={busy || !matches}
            onClick={onConfirm}
            className="flex-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg py-2"
          >
            {busy ? "Deleting…" : "Permanently delete"}
          </button>
          <button onClick={onCancel} className="text-sm font-medium text-slate-500 hover:text-slate-700 px-3">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
