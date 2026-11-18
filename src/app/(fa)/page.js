import { getDictionary } from "@/lib/locales";
import { HeroSection } from "@/components/home/HeroSection";
import { AboutSection } from "@/components/home/AboutSection";
import { FeaturedProjectsSection } from "@/components/home/FeaturedProjectsSection";
import { SkillsSection } from "@/components/home/SkillsSection";
import { CtaSection } from "@/components/home/CtaSection";

export default function PersianHomePage() {
  const dict = getDictionary("fa");

  return (
    <main>
      <HeroSection dict={dict} />
      <AboutSection dict={dict} />
      <FeaturedProjectsSection dict={dict} />
      <SkillsSection dict={dict} />
      <CtaSection dict={dict} />
    </main>
  );
}
