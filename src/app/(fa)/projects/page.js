import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProjectsGrid } from "@/components/projects/ProjectsGrid";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { getPublishedProjects } from "@/modules/projects/projects.service";

export const metadata = {
  title: "پروژه‌ها | محمد متاجی",
  description: "گزیده‌ای از پروژه‌ها و سیستم‌های نرم‌افزاری توسعه‌یافته توسط محمد متاجی.",
};

export default async function PersianProjectsPage() {
  const dict = getDictionary("fa");
  const projectsPage = dict?.projectsPage;
  const projects = await getPublishedProjects("fa");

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
        <ProjectsGrid projects={projects} dict={dict} locale="fa" />
      </Container>
    </main>
  );
}
