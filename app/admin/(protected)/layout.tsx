import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import { AdminNavbar } from "@/components/AdminNavbar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <AdminNavbar username={session.username} />
      <main className="flex-1 flex flex-col min-w-0">{children}</main>
    </div>
  );
}
