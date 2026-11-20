import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authService } from "@/modules/auth/auth.service";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const metadata = {
  title: "پیشخوان مدیریت | Mohamad_MTJ",
  description: "داشبورد سیستم مدیریت پورتفولیو",
};

export default async function ProtectedAdminLayout({ children }) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("session_id")?.value;

  if (!sessionToken) {
    redirect("/admin/login");
  }

  const auth = await authService.validateSession(sessionToken);
  if (!auth) {
    redirect("/admin/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <AdminHeader admin={auth.admin} />
      <div className="flex flex-1">
        <AdminSidebar />
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
