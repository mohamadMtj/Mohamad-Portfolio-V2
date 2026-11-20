import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authService } from "@/modules/auth/auth.service";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata = {
  title: "ورود به مدیریت | Mohamad_MTJ",
  description: "ورود به پنل مدیریت سیستم پورتفولیو",
};

export default async function AdminLoginPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("session_id")?.value;

  if (sessionToken) {
    const auth = await authService.validateSession(sessionToken);
    if (auth) {
      redirect("/admin");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <LoginForm />
    </main>
  );
}
