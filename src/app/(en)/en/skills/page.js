import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillsCatalog } from "@/components/skills/SkillsCatalog";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { getSkillsCatalog } from "@/modules/skills/skills.service";

export const metadata = {
  title: "Skills & Technologies | Mohamad Motaghi",
  description:
    "A comprehensive catalog of technical skills, frameworks, and engineering tools by Mohamad Motaghi.",
  alternates: {
    canonical: "/en/skills",
  },
  openGraph: {
    title: "Skills & Technologies | Mohamad Motaghi",
    description:
      "A comprehensive catalog of technical skills, frameworks, and engineering tools by Mohamad Motaghi.",
    type: "website",
    url: "/en/skills",
  },
};

export default async function EnglishSkillsPage() {
  const dict = getDictionary("en");
  const catalog = await getSkillsCatalog("en");
  const pageDict = dict?.skillsPage;

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/skills" />
      <Container className="flex flex-col gap-10">
        <SectionHeading
          as="h1"
          eyebrow={pageDict?.eyebrow}
          title={pageDict?.title}
          description={pageDict?.description}
          align="start"
        />
        <SkillsCatalog catalog={catalog} dict={dict} locale="en" />
      </Container>
    </main>
  );
}
