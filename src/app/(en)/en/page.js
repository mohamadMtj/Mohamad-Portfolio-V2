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

export default async function EnglishHomePage() {
  const dict = getDictionary("en");
  const featuredProjects = await getFeaturedProjects("en", 3);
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
    profileRepository.findPublicProfileSummary("en"),
    getPublishedEducations("en"),
    getPublishedExperiences("en"),
    getPublishedProjects("en"),
    getSkillsCatalog("en"),
    getPublicHeroJobTitles(),
  ]);

  const aboutStats = [
    experiences.length > 0 ? { kind: "experiences", value: experiences.length, label: "Work Experiences" } : null,
    (skillsCatalog?.totalSkills || 0) > 0
      ? { kind: "skills", value: skillsCatalog.totalSkills, label: "Technical Skills" }
      : null,
    (skillsCatalog?.categories?.length || 0) > 0
      ? { kind: "domains", value: skillsCatalog.categories.length, label: "Technical Domains" }
      : null,
    publishedProjects.length > 0
      ? { kind: "projects", value: publishedProjects.length, label: "Published Projects" }
      : educations.length > 0
        ? { kind: "education", value: educations.length, label: "Academic Degree" }
        : null,
  ].filter(Boolean);

  return (
    <main>
      <HeroSection
        dict={dict}
        locale="en"
        socialLinks={socialLinks}
        profile={profile}
        heroJobTitles={heroJobTitles}
      />
      <AboutSection
        dict={dict}
        locale="en"
        profile={profile}
        stats={aboutStats}
      />
      <TechnologiesSection domains={skillsCatalog?.categories || []} locale="en" />
      <SkillsSection
        dict={dict}
        categories={skillsCatalog?.categories || []}
        locale="en"
      />
      <FeaturedProjectsSection
        dict={dict}
        projects={featuredProjects}
        locale="en"
      />
      <CtaSection dict={dict} locale="en" email={profile?.email || null} />
    </main>
  );
}
