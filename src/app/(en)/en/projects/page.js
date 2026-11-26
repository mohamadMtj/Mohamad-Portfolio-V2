import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ProjectsGrid } from "@/components/projects/ProjectsGrid";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { getPublishedProjects } from "@/modules/projects/projects.service";

export const metadata = {
  title: "Projects | Mohamad Motaghi",
  description:
    "A showcase of engineered software systems and applications by Mohamad Motaghi.",
};

export default async function EnglishProjectsPage() {
  const dict = getDictionary("en");
  const projectsPage = dict?.projectsPage;
  const projects = await getPublishedProjects("en");

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/projects" />
      <Container className="flex flex-col gap-10">
        <SectionHeading
          as="h1"
          eyebrow={projectsPage?.eyebrow}
          title={projectsPage?.title}
          description={projectsPage?.description}
          align="start"
        />
        <ProjectsGrid projects={projects} dict={dict} locale="en" />
      </Container>
    </main>
  );
}
