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
    <main className="py-14 sm:py-20 lg:py-24 overflow-x-clip">
      <SetAlternateHref href="/experience" />
      <Container className="flex flex-col gap-16 sm:gap-20">
        {/* Section 1: Work Experience (Main Page Heading h1) */}
        <section
          aria-labelledby="experience-heading"
          className="flex flex-col gap-8 sm:gap-10"
        >
          <SectionHeading
            as="h1"
            id="experience-heading"
            eyebrow={pageDict?.eyebrow}
            title={pageDict?.experienceTitle || "Work Experience"}
            description={pageDict?.experienceDescription}
            align="start"
          />

          <ExperienceTimeline
            experiences={experiences}
            dict={pageDict}
            locale="en"
          />
        </section>

        {/* Section 2: Education (h2) */}
        <section
          aria-labelledby="education-heading"
          className="flex flex-col gap-8 border-t border-border/70 pt-14 sm:pt-16"
        >
          <div className="flex flex-col gap-1.5">
            <h2
              id="education-heading"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              {pageDict?.educationTitle}
            </h2>
            {pageDict?.educationDescription && (
              <p className="max-w-2xl text-sm leading-relaxed text-text-secondary sm:text-base">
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
