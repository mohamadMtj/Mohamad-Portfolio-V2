import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";

export default function PersianHomePage() {
  const dict = getDictionary("fa");

  return (
    <main className="min-h-screen py-16">
      <Container className="flex flex-col gap-8">
        <header className="flex items-center justify-between border-b border-border pb-6">
          <Badge variant="primary">پوسته فارسی (RTL)</Badge>
          <LanguageSwitcher currentLocale="fa" alternateHref="/en" />
        </header>

        <section className="py-12">
          <SectionHeading
            eyebrow="معماری فاز ۲.۳"
            title={dict.siteTitle}
            description={dict.siteDescription}
            align="start"
          />
        </section>
      </Container>
    </main>
  );
}
