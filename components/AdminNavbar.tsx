"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logoutAdmin } from "@/lib/admin-api-client";

const LINKS = [
  { href: "/admin/dashboard", label: "Overview" },
  { href: "/admin/doctors", label: "Doctors" },
  { href: "/admin/patients", label: "Patients" },
  { href: "/admin/consultations", label: "Consultations" },
  { href: "/admin/prescriptions", label: "Prescriptions" },
  { href: "/admin/manufacturers", label: "Manufacturers" },
];

export function AdminNavbar({ username }: { username: string }) {
  const router = useRouter();
  const pathname = usePathname();

  async function handleSignOut() {
    await logoutAdmin();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <header className="h-16 shrink-0 border-b border-slate-200 bg-white flex items-center justify-between px-6 sticky top-0 z-20">
      <div className="flex items-center gap-8">
        <Link href="/admin/dashboard" className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-slate-800 text-white flex items-center justify-center text-xs font-bold">
            A
          </span>
          <span className="font-semibold text-slate-800">RxPulse Admin</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${
                pathname.startsWith(l.href) ? "bg-slate-100 text-slate-800" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400 hidden sm:inline">{username}</span>
        <button
          onClick={handleSignOut}
          className="text-sm font-medium text-rose-600 hover:text-rose-700 border border-rose-200 hover:border-rose-300 rounded-lg px-3 py-1.5"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
