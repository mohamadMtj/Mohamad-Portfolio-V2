import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SectionHeading } from "@/components/ui/SectionHeading";

export default function AdminHomePage() {
  return (
    <main className="min-h-screen py-16">
      <Container className="flex flex-col gap-8">
        <header className="flex items-center justify-between border-b border-border pb-6">
          <Badge variant="accent">محیط مدیریت (ایزوله)</Badge>
          <span className="text-xs text-muted">نسخه تست معماری ۲.۳</span>
        </header>

        <section className="py-6">
          <SectionHeading
            eyebrow="پنل مدیریت"
            title="پوسته اختصاصی مدیریت سیستم"
            description="این پوسته ریشه به شکل مستقل از فرانت‌اند عمومی تفکیک شده است و ناوبری یا فوتر عمومی در آن بارگذاری نمی‌شود."
            align="start"
          />

          <div className="mt-8">
            <Card hover={false} className="max-w-xl">
              <h3 className="text-base font-semibold text-foreground">
                وضعیت پوسته مدیریت
              </h3>
              <p className="mt-2 text-sm text-muted">
                پوسته ریشه مستقل ادمین آماده شده است. کنترل دسترسی و احراز هویت در فازهای بعدی در سطوح لایه سرویس و میدل‌ویر اعمال خواهد شد.
              </p>
            </Card>
          </div>
        </section>
      </Container>
    </main>
  );
}
