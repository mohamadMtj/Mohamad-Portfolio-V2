import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { HeroPortraitComposition } from "@/components/home/HeroPortraitComposition";
import { HeroMobileView } from "@/components/home/HeroMobileView";
import { SocialLinks } from "@/components/common/SocialLinks";
import { MotionFadeIn } from "@/components/motion";

/**
 * Hero section for the homepage with balanced desktop composition (Server Component).
 * Features authentic technical terminal canvas, ambient illumination, and clear conversion CTAs.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {string} [props.locale="fa"] - Current locale ("fa" | "en")
 * @param {Array} [props.socialLinks] - Public social links from CMS
 */
export function HeroSection({ dict, locale = "fa", socialLinks }) {
  const hero = dict?.home?.hero;
  const isEn = locale === "en";
  const projectsHref = isEn ? "/en/projects" : "/projects";
  const contactHref = isEn ? "/en/contact" : "/contact";

  return (
    <section className="relative overflow-hidden pt-5 pb-10 sm:pt-8 sm:pb-16 lg:py-28">
      {/* Ambient background lighting */}
      <div className="absolute inset-0 bg-ambient-hero pointer-events-none -z-10" aria-hidden="true" />
      <div className="absolute inset-0 bg-tech-grid opacity-20 pointer-events-none -z-10" aria-hidden="true" />

      <Container>
        {/* Mobile View: Concept 5 (Centered Portrait with Futuristic 3D Purple-Blue Halo) */}
        <HeroMobileView dict={dict} locale={locale} socialLinks={socialLinks} />

        {/* Desktop View: Preserved Bilateral Layout (Narrative + Developer Portrait Workstation) */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-8 items-center">
          {/* Narrative Column */}
          <MotionFadeIn viewport={false} duration={0.5} className="flex flex-col items-start gap-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="glow">
                <span className="h-1.5 w-1.5 rounded-full bg-success me-2 inline-block animate-pulse" aria-hidden="true" />
                <span>{hero?.eyebrow || (isEn ? "Engineering Portfolio" : "پورتفولیو تخصصی")}</span>
              </Badge>
            </div>

            <div className="flex flex-col gap-3.5">
              <h1 className="font-editorial text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.15]">
                {hero?.title || (isEn ? "Mohamad Motaghi" : "محمد متاجی")}
              </h1>
              <p className="text-lg font-medium text-transparent bg-clip-text bg-gradient-to-r from-primary via-hover to-border-focus sm:text-2xl">
                {hero?.subtitle || (isEn ? "Full-Stack Developer | AI Engineering Enthusiast" : "توسعه‌دهنده فول‌استک | علاقه‌مند به مهندسی هوش مصنوعی")}
              </p>
              <p className="max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
                {hero?.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link href={projectsHref}>
                <Button variant="glow" size="lg">
                  {hero?.primaryCta || (isEn ? "Explore Projects" : "مشاهده پروژه‌ها")}
                </Button>
              </Link>
              <Link href={contactHref}>
                <Button variant="outline" size="lg">
                  {hero?.secondaryCta || (isEn ? "Get in Touch" : "ارتباط و همکاری")}
                </Button>
              </Link>
            </div>

            <div className="pt-1">
              <SocialLinks links={socialLinks} locale={locale} variant="hero" />
            </div>
          </MotionFadeIn>

          {/* Visual Anchor (Developer Portrait Composition) */}
          <MotionFadeIn viewport={false} delay={0.15} duration={0.5} className="w-full lg:col-span-5">
            <HeroPortraitComposition locale={locale} />
          </MotionFadeIn>
        </div>
      </Container>
    </section>
  );
}

export default HeroSection;
