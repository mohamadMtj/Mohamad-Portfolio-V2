import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillsCatalog } from "@/components/skills/SkillsCatalog";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { getSkillsCatalog } from "@/modules/skills/skills.service";

export const metadata = {
  title: "مهارت‌ها و فناوری‌ها | محمد متاجی",
  description:
    "کاتالوگ مهارت‌های فنی، فناوری‌ها و ابزارهای مورد استفاده در مهندسی نرم‌افزار توسط محمد متاجی.",
  alternates: {
    canonical: "/skills",
  },
  openGraph: {
    title: "مهارت‌ها و فناوری‌ها | محمد متاجی",
    description:
      "کاتالوگ مهارت‌های فنی، فناوری‌ها و ابزارهای مورد استفاده در مهندسی نرم‌افزار توسط محمد متاجی.",
    type: "website",
    url: "/skills",
  },
};

export default async function PersianSkillsPage() {
  const dict = getDictionary("fa");
  const catalog = await getSkillsCatalog("fa");
  const pageDict = dict?.skillsPage;

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/en/skills" />
      <Container className="flex flex-col gap-10">
        <SectionHeading
          as="h1"
          eyebrow={pageDict?.eyebrow}
          title={pageDict?.title}
          description={pageDict?.description}
          align="start"
        />
        <SkillsCatalog catalog={catalog} dict={dict} locale="fa" />
      </Container>
    </main>
  );
}
