import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { getPublishedExperiences } from "@/modules/experience/experience.service";
import { getPublishedEducations } from "@/modules/education/education.service";
import { ExperienceTimeline } from "@/components/experience/ExperienceTimeline";
import { EducationTimeline } from "@/components/education/EducationTimeline";

export const metadata = {
  title: "سوابق شغلی و تحصیلی | محمد متاجی",
  description:
    "مروری بر سوابق کاری در حوزه مهندسی نرم‌افزار، مسئولیت‌های فنی و سوابق تحصیلی محمد متاجی.",
  alternates: {
    canonical: "/experience",
  },
  openGraph: {
    title: "سوابق شغلی و تحصیلی | محمد متاجی",
    description:
      "مروری بر سوابق کاری در حوزه مهندسی نرم‌افزار، مسئولیت‌های فنی و سوابق تحصیلی محمد متاجی.",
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
    <main className="py-14 sm:py-20 lg:py-24 overflow-x-clip">
      <SetAlternateHref href="/en/experience" />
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
            title={pageDict?.experienceTitle || "سوابق شغلی"}
            description={pageDict?.experienceDescription}
            align="start"
          />

          <ExperienceTimeline
            experiences={experiences}
            dict={pageDict}
            locale="fa"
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
            locale="fa"
          />
        </section>
      </Container>
    </main>
  );
}
