import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { getPublishedExperiences } from "@/modules/experience/experience.service";
import { getPublishedEducations } from "@/modules/education/education.service";
import { ExperienceTimeline } from "@/components/experience/ExperienceTimeline";
import { EducationTimeline } from "@/components/education/EducationTimeline";

export const metadata = {
  title: "Professional Experience & Education | Mohamad Motaghi",
  description:
    "An overview of software engineering roles, technical responsibilities, and academic background of Mohamad Motaghi.",
  alternates: {
    canonical: "/en/experience",
  },
  openGraph: {
    title: "Professional Experience & Education | Mohamad Motaghi",
    description:
      "An overview of software engineering roles, technical responsibilities, and academic background of Mohamad Motaghi.",
    type: "website",
    url: "/en/experience",
  },
};

export default async function EnglishExperiencePage() {
  const dict = getDictionary("en");
  const pageDict = dict?.experiencePage;

  // Concurrent domain data fetching
  const [experiences, educations] = await Promise.all([
    getPublishedExperiences("en"),
    getPublishedEducations("en"),
  ]);

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/experience" />
      <Container className="flex flex-col gap-16 sm:gap-24">
        {/* Page Main Header (h1) */}
        <SectionHeading
          as="h1"
          eyebrow={pageDict?.eyebrow}
          title={pageDict?.title}
          description={pageDict?.description}
          align="start"
        />

        {/* Section 1: Professional Experience (h2) */}
        <section
          aria-labelledby="experience-heading"
          className="flex flex-col gap-8"
        >
          <div className="flex flex-col gap-1.5 border-b border-border/60 pb-4">
            <h2
              id="experience-heading"
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              {pageDict?.experienceTitle}
            </h2>
            {pageDict?.experienceDescription && (
              <p className="max-w-2xl text-sm leading-relaxed text-muted">
                {pageDict.experienceDescription}
              </p>
            )}
          </div>
          <ExperienceTimeline
            experiences={experiences}
            dict={pageDict}
            locale="en"
          />
        </section>

        {/* Section 2: Education (h2) */}
        <section
          aria-labelledby="education-heading"
          className="flex flex-col gap-8"
        >
          <div className="flex flex-col gap-1.5 border-b border-border/60 pb-4">
            <h2
              id="education-heading"
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              {pageDict?.educationTitle}
            </h2>
            {pageDict?.educationDescription && (
              <p className="max-w-2xl text-sm leading-relaxed text-muted">
                {pageDict.educationDescription}
              </p>
            )}
          </div>
          <EducationTimeline
            educations={educations}
            dict={pageDict}
            locale="en"
          />
        </section>
      </Container>
    </main>
  );
}
