"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PulseLogo } from "@/components/PulseLogo";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui/Button";
import { getCurrentAdmin, loginAdmin } from "@/lib/admin-api-client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCurrentAdmin()
      .then(() => router.replace("/admin/dashboard"))
      .catch(() => setCheckingSession(false));
  }, [router]);

  if (checkingSession) return <div className="min-h-screen bg-slate-50" />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await loginAdmin(username, password);
      router.push("/admin/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4">
      <Link href="/login" className="mb-6">
        <PulseLogo />
      </Link>

      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
        <h1 className="text-lg font-semibold text-slate-800">Admin access</h1>
        <p className="text-sm text-slate-500 mt-1">System administration — not for clinical use.</p>

        <form onSubmit={submit} className="space-y-3 mt-5">
          <Field label="Username">
            <input
              required
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </Field>
          <Field label="Password">
            <input
              required
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </Field>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <Button type="submit" variant="primary" size="md" disabled={busy} className="w-full mt-1">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>

      <Link href="/login" className="mt-6 text-xs text-slate-400 hover:text-slate-600">
        ← back to patient/doctor login
      </Link>
    </div>
  );
}
