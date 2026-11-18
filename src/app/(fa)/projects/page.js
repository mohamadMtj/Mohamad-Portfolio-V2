import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProjectsGrid } from "@/components/projects/ProjectsGrid";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";

export const metadata = {
  title: "پروژه‌ها | محمد متقی",
  description: "گزیده‌ای از پروژه‌ها و سیستم‌های نرم‌افزاری توسعه‌یافته توسط محمد متقی.",
};

export default function PersianProjectsPage() {
  const dict = getDictionary("fa");
  const projectsPage = dict?.projectsPage;

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/en/projects" />
      <Container className="flex flex-col gap-10">
        <SectionHeading
          as="h1"
          eyebrow={projectsPage?.eyebrow}
          title={projectsPage?.title}
          description={projectsPage?.description}
          align="start"
        />
        <ProjectsGrid projects={[]} dict={dict} />
      </Container>
    </main>
  );
}
