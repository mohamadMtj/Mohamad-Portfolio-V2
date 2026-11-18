import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { getPublishedExperiences } from "@/modules/experience/experience.service";
import { getPublishedEducations } from "@/modules/education/education.service";
import { ExperienceTimeline } from "@/components/experience/ExperienceTimeline";
import { EducationTimeline } from "@/components/education/EducationTimeline";

export const metadata = {
  title: "سوابق شغلی و تحصیلی | محمد متقی",
  description:
    "مروری بر سوابق کاری در حوزه مهندسی نرم‌افزار، مسئولیت‌های فنی و سوابق تحصیلی محمد متقی.",
  alternates: {
    canonical: "/experience",
  },
  openGraph: {
    title: "سوابق شغلی و تحصیلی | محمد متقی",
    description:
      "مروری بر سوابق کاری در حوزه مهندسی نرم‌افزار، مسئولیت‌های فنی و سوابق تحصیلی محمد متقی.",
    type: "website",
    url: "/experience",
  },
};

export default async function PersianExperiencePage() {
  const dict = getDictionary("fa");
  const pageDict = dict?.experiencePage;

  // Concurrent domain data fetching
  const [experiences, educations] = await Promise.all([
    getPublishedExperiences("fa"),
    getPublishedEducations("fa"),
  ]);

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/en/experience" />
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
            locale="fa"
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
            locale="fa"
          />
        </section>
      </Container>
    </main>
  );
}
