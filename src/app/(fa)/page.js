import { getDictionary } from "@/lib/locales";
import { HeroSection } from "@/components/home/HeroSection";
import { AboutSection } from "@/components/home/AboutSection";
import { TechnologiesSection } from "@/components/home/TechnologiesSection";
import { FeaturedProjectsSection } from "@/components/home/FeaturedProjectsSection";
import { SkillsSection } from "@/components/home/SkillsSection";
import { CtaSection } from "@/components/home/CtaSection";
import { getFeaturedProjects, getPublishedProjects } from "@/modules/projects/projects.service";
import { getPublicSocialLinks } from "@/modules/profile/profile.service";
import { profileRepository } from "@/modules/profile/profile.repository";
import { getPublishedEducations } from "@/modules/education/education.service";
import { getPublishedExperiences } from "@/modules/experience/experience.service";
import { getSkillsCatalog } from "@/modules/skills/skills.service";
import { getPublicHeroJobTitles } from "@/modules/hero/hero.service";

export default async function PersianHomePage() {
  const dict = getDictionary("fa");
  const featuredProjects = await getFeaturedProjects("fa", 3);
  const [
    socialLinks,
    profile,
    educations,
    experiences,
    publishedProjects,
    skillsCatalog,
    heroJobTitles,
  ] = await Promise.all([
    getPublicSocialLinks(),
    profileRepository.findPublicProfileSummary("fa"),
    getPublishedEducations("fa"),
    getPublishedExperiences("fa"),
    getPublishedProjects("fa"),
    getSkillsCatalog("fa"),
    getPublicHeroJobTitles(),
  ]);

  const aboutStats = [
    experiences.length > 0 ? { kind: "experiences", value: experiences.length, label: "سابقه کاری" } : null,
    (skillsCatalog?.totalSkills || 0) > 0
      ? { kind: "skills", value: skillsCatalog.totalSkills, label: "مهارت فنی" }
      : null,
    (skillsCatalog?.categories?.length || 0) > 0
      ? { kind: "domains", value: skillsCatalog.categories.length, label: "حوزه تخصصی" }
      : null,
    publishedProjects.length > 0
      ? { kind: "projects", value: publishedProjects.length, label: "پروژه منتشرشده" }
      : educations.length > 0
        ? { kind: "education", value: educations.length, label: "مقطع تحصیلی" }
        : null,
  ].filter(Boolean);

  return (
    <main>
      <HeroSection
        dict={dict}
        locale="fa"
        socialLinks={socialLinks}
        profile={profile}
        heroJobTitles={heroJobTitles}
      />
      <AboutSection
        dict={dict}
        locale="fa"
        profile={profile}
        stats={aboutStats}
      />
      <TechnologiesSection domains={skillsCatalog?.categories || []} locale="fa" />
      <SkillsSection
        dict={dict}
        categories={skillsCatalog?.categories || []}
        locale="fa"
      />
      <FeaturedProjectsSection
        dict={dict}
        projects={featuredProjects}
        locale="fa"
      />
      <CtaSection dict={dict} locale="fa" email={profile?.email || null} />
    </main>
  );
}
