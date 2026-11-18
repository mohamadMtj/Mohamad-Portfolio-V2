import { getDictionary } from "@/lib/locales";
import { HeroSection } from "@/components/home/HeroSection";
import { AboutSection } from "@/components/home/AboutSection";
import { FeaturedProjectsSection } from "@/components/home/FeaturedProjectsSection";
import { SkillsSection } from "@/components/home/SkillsSection";
import { CtaSection } from "@/components/home/CtaSection";

export default function EnglishHomePage() {
  const dict = getDictionary("en");

  return (
    <main>
      <HeroSection dict={dict} locale="en" />
      <AboutSection dict={dict} locale="en" />
      <FeaturedProjectsSection dict={dict} locale="en" />
      <SkillsSection dict={dict} locale="en" />
      <CtaSection dict={dict} locale="en" />
    </main>
  );
}
