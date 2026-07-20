"use client";

import { useEffect, useState } from "react";
import type { PrescriptionShare } from "@/lib/types";

export function ShareModal({
  onShare,
  onListShares,
  onRevoke,
  onClose,
}: {
  onShare: (email: string) => Promise<unknown>;
  onListShares: () => Promise<PrescriptionShare[]>;
  onRevoke: (shareId: number) => Promise<unknown>;
  onClose: () => void;
}) {
  const [email, setEmail] = useState("");
  const [shares, setShares] = useState<PrescriptionShare[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function load() {
    onListShares().then(setShares);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setError(null);
    setSent(false);
    try {
      await onShare(email.trim());
      setEmail("");
      setSent(true);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function revoke(shareId: number) {
    setBusy(true);
    try {
      await onRevoke(shareId);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const active = shares?.filter((s) => !s.revoked_at) ?? [];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6">
        <h2 className="text-sm font-semibold">Share this prescription</h2>
        <p className="text-xs text-slate-400 mt-1">
          They'll get an email with a link. They'll need to verify that same email address with a one-time code
          before they can view it.
        </p>

        <form onSubmit={submit} className="flex gap-2 mt-4">
          <input
            type="email"
            required
            className="input flex-1"
            placeholder="someone@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button
            disabled={busy || !email.trim()}
            className="bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-4"
          >
            {busy ? "…" : "Share"}
          </button>
        </form>
        {sent && <p className="text-xs text-emerald-600 mt-2">Sent.</p>}
        {error && <p className="text-xs text-rose-600 mt-2">{error}</p>}

        {active.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Shared with</p>
            <div className="space-y-1.5">
              {active.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <span className="text-sm text-slate-700">{s.shared_email}</span>
                  <button
                    disabled={busy}
                    onClick={() => revoke(s.id)}
                    className="text-xs text-rose-600 hover:text-rose-700 font-medium"
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <button onClick={onClose} className="mt-5 w-full text-sm font-medium text-slate-500 hover:text-slate-700">
          Close
        </button>
      </div>
    </div>
  );
}
