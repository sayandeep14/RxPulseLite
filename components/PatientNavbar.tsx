"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { PulseLogo } from "@/components/PulseLogo";
import { logoutPatient } from "@/lib/patient-api-client";
import type { PatientAccount } from "@/lib/types";

const LINKS = [
  { href: "/patient/dashboard", label: "Dashboard" },
  { href: "/patient/doctors", label: "Find a doctor" },
  { href: "/patient/appointments", label: "Appointments" },
  { href: "/patient/remedies", label: "Home remedies" },
];

export function PatientNavbar({ patient }: { patient: PatientAccount }) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await logoutPatient();
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <header className="h-16 shrink-0 border-b border-slate-200 bg-white flex items-center justify-between px-6 sticky top-0 z-20">
      <div className="flex items-center gap-8">
        <Link href="/patient/dashboard">
          <PulseLogo />
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${
                pathname.startsWith(l.href) ? "bg-teal-50 text-teal-700" : "text-slate-600 hover:text-teal-700"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="relative">
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2 text-left rounded-lg px-2 py-1.5 hover:bg-slate-50"
        >
          <span className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center text-sm font-semibold">
            {patient.name.trim().charAt(0).toUpperCase()}
          </span>
          <span className="hidden md:block">
            <p className="text-sm font-medium leading-tight">{patient.name}</p>
            <p className="text-xs text-slate-400 leading-tight">{patient.email}</p>
          </span>
        </button>

        {menuOpen && (
          <>
            <button className="fixed inset-0 z-10 cursor-default" aria-hidden onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg z-20 py-1">
              <div className="px-3 py-2 border-b border-slate-100 md:hidden space-y-1">
                {LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="block text-sm text-slate-700"
                    onClick={() => setMenuOpen(false)}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
              <Link
                href="/patient/settings"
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
    </header>
  );
}
