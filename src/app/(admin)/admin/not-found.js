import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export default function AdminNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center py-16">
      <Container className="flex max-w-md flex-col items-center text-center">
        <span className="text-6xl font-extrabold tracking-tight text-accent">
          ۴۰۴
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          صفحه مدیریت یافت نشد
        </h1>
        <p className="mt-3 text-sm text-muted">
          مسیر درخواستی در بخش مدیریت وجود ندارد یا معتبر نیست.
        </p>
        <div className="mt-8">
          <Link href="/admin">
            <Button variant="secondary" size="md">
              بازگشت به پیشخوان مدیریت
            </Button>
          </Link>
        </div>
      </Container>
    </main>
  );
}
