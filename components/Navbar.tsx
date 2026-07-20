"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PulseLogo } from "@/components/PulseLogo";
import { logoutDoctor } from "@/lib/api-client";
import type { Doctor } from "@/lib/types";

export function Navbar({ doctor }: { doctor: Doctor }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await logoutDoctor();
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <header className="h-16 shrink-0 border-b border-slate-200 bg-white flex items-center justify-between px-6 sticky top-0 z-20">
      <Link href="/dashboard">
        <PulseLogo />
      </Link>

      <div className="flex items-center gap-4">
        <Link
          href="/appointments"
          className="hidden sm:inline-flex items-center text-sm font-medium text-slate-600 hover:text-teal-700 px-2"
        >
          Appointments
        </Link>
        <Link
          href="/referrals"
          className="hidden sm:inline-flex items-center text-sm font-medium text-slate-600 hover:text-teal-700 px-2"
        >
          Referrals
        </Link>
        <Link
          href="/patients/new"
          className="hidden sm:inline-flex items-center text-sm font-medium bg-gradient-to-r from-teal-500 to-emerald-500 hover:shadow-[0_6px_20px_rgba(20,184,166,0.4)] text-white rounded-xl px-4 py-2 transition-shadow"
        >
          + New patient
        </Link>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 text-left rounded-lg px-2 py-1.5 hover:bg-slate-50"
          >
            <span className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-sm font-semibold">
              {doctor.name.trim().charAt(0).toUpperCase()}
            </span>
            <span className="hidden md:block">
              <p className="text-sm font-medium leading-tight">{doctor.name}</p>
              <p className="text-xs text-slate-400 leading-tight">{doctor.specialty}</p>
            </span>
          </button>

          {menuOpen && (
            <>
              <button
                className="fixed inset-0 z-10 cursor-default"
                aria-hidden
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg z-20 py-1">
                <div className="px-3 py-2 border-b border-slate-100 sm:hidden space-y-1">
                  <Link
                    href="/appointments"
                    className="block text-sm text-slate-700"
                    onClick={() => setMenuOpen(false)}
                  >
                    Appointments
                  </Link>
                  <Link
                    href="/referrals"
                    className="block text-sm text-slate-700"
                    onClick={() => setMenuOpen(false)}
                  >
                    Referrals
                  </Link>
                  <Link
                    href="/patients/new"
                    className="block text-sm text-teal-700 font-medium"
                    onClick={() => setMenuOpen(false)}
                  >
                    + New patient
                  </Link>
                </div>
                <Link
                  href="/settings"
                  onClick={() => setMenuOpen(false)}
                  className="block px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Settings
                </Link>
                <button
                  onClick={handleSignOut}
                  disabled={signingOut}
                  className="w-full text-left px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                >
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
