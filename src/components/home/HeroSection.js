import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { HeroPortraitComposition } from "@/components/home/HeroPortraitComposition";
import { HeroMobileView } from "@/components/home/HeroMobileView";
import { RotatingJobTitle } from "@/components/home/RotatingJobTitle";
import { resolveHeroRoles, splitHeroHeadline } from "@/components/home/heroTextUtils";
import { SocialLinks } from "@/components/common/SocialLinks";
import { MotionFadeIn } from "@/components/motion";
import { cn } from "@/lib/utils";

/**
 * Editorial / futuristic Hero section for the homepage (Server Component).
 * Desktop features a clean bilateral composition (narrative start + framed portrait end)
 * with staggered Motion entrances, while mobile renders a portrait-first layered layout.
 * Preserves locked Daylight/Nightfall color palettes, existing dictionary/CMS copy, and CTAs.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Current locale ("fa" | "en")
 * @param {Array} [props.socialLinks] - Public social links from CMS
 * @param {Object|null} [props.profile=null] - Optional public CMS profile summary
 * @param {Object|null} [props.heroJobTitles=null] - CMS-managed Hero job titles config
 */
export function HeroSection({
  dict,
  locale = "fa",
  socialLinks,
  profile = null,
  heroJobTitles = null,
}) {
  const hero = dict?.home?.hero;
  const isEn = locale === "en";
  const projectsHref = isEn ? "/en/projects" : "/projects";
  const contactHref = isEn ? "/en/contact" : "/contact";

  const titleText = hero?.title || profile?.fullName || (isEn ? "Mohamad Mataji" : "محمد متاجی");
  const descriptionText = hero?.description || profile?.bio || "";
  const eyebrowText = hero?.eyebrow || (isEn ? "Engineering Portfolio" : "پورتفولیو تخصصی");
  const isAvailable =
    typeof profile?.isAvailableForHire === "boolean" ? profile.isAvailableForHire : true;

  const { primaryLine, accentLine } = splitHeroHeadline(titleText);
  const { roleLead, rotatingTitles, rotationIntervalMs } = resolveHeroRoles(
    hero,
    profile,
    isEn,
    heroJobTitles
  );

  return (
    <section className="relative overflow-hidden pt-6 pb-12 sm:pt-10 sm:pb-16 lg:py-24 xl:py-28">
      {/* Subtle theme-aware ambient lighting and editorial background texture */}
      <div className="absolute inset-0 bg-ambient-hero pointer-events-none -z-10" aria-hidden="true" />
      <div className="absolute inset-0 bg-tech-grid opacity-20 pointer-events-none -z-10" aria-hidden="true" />

      <Container>
        {/* Mobile Hero: Portrait-First Layered Editorial Composition */}
        <HeroMobileView
          dict={dict}
          locale={locale}
          socialLinks={socialLinks}
          profile={profile}
          heroJobTitles={heroJobTitles}
        />

        {/* Desktop Hero: Editorial Bilateral Split (Narrative + Rectangular Portrait Frame) */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-12 xl:gap-16 items-center">
          {/* Narrative Column (inline-start: Left on LTR English, Right on RTL Persian) */}
          <div className="flex flex-col items-start gap-6 lg:col-span-7">
            {/* 1. Staggered Eyebrow */}
            <MotionFadeIn viewport={false} delay={0} duration={0.45} y={10}>
              <div className="inline-flex items-center gap-3 rounded-full border border-border-strong/75 bg-surface-glass/80 px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-px w-4 bg-accent" aria-hidden="true" />
                {isAvailable && (
                  <span
                    className="h-2 w-2 rounded-full bg-success animate-pulse ring-2 ring-success/20"
                    aria-hidden="true"
                  />
                )}
                <span className="text-xs font-semibold tracking-wide text-foreground/90">
                  {eyebrowText}
                </span>
              </div>
            </MotionFadeIn>

            {/* 2. Staggered Bold Single-Line Editorial Headline */}
            <MotionFadeIn viewport={false} delay={0.08} duration={0.5} y={14}>
              <h1
                className={cn(
                  "font-editorial tracking-tight text-foreground whitespace-nowrap leading-[1.12]",
                  isEn
                    ? "font-bold text-5xl xl:text-[3.75rem]"
                    : "font-extrabold text-5xl xl:text-[3.75rem]"
                )}
              >
                <span>{primaryLine}</span>
                {accentLine && (
                  <>
                    {"\u00A0"}
                    <span className="text-border-focus border-b-[3px] border-accent/70 pb-0.5">
                      {accentLine}
                    </span>
                  </>
                )}
              </h1>
            </MotionFadeIn>

            {/* 3. Staggered Role Specialization & Concise Description */}
            <MotionFadeIn
              viewport={false}
              delay={0.16}
              duration={0.5}
              y={14}
              className="flex flex-col gap-3.5"
            >
              <p className="text-lg xl:text-xl font-semibold leading-snug text-foreground/90 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>{roleLead}</span>
                {rotatingTitles.length > 0 && (
                  <>
                    <span className="text-accent font-mono" aria-hidden="true">
                      /
                    </span>
                    <RotatingJobTitle titles={rotatingTitles} intervalMs={rotationIntervalMs} />
                  </>
                )}
              </p>
              {descriptionText && (
                <p className="max-w-xl text-base xl:text-lg leading-relaxed text-text-secondary">
                  {descriptionText}
                </p>
              )}
            </MotionFadeIn>

            {/* 4. Staggered Action CTAs (Theme Accent Primary + Transparent Border Secondary) */}
            <MotionFadeIn
              viewport={false}
              delay={0.24}
              duration={0.5}
              y={12}
              className="flex flex-wrap items-center gap-4 pt-2"
            >
              <Link href={projectsHref}>
                <Button
                  variant="cyan"
                  size="lg"
                  className="rounded-xl px-7 shadow-[var(--glow-accent)] transition-all duration-200 hover:-translate-y-0.5"
                >
                  {hero?.primaryCta || (isEn ? "Explore Projects" : "مشاهده پروژه‌ها")}
                </Button>
              </Link>
              <Link href={contactHref}>
                <Button
                  variant="outline"
                  size="lg"
                  className="rounded-xl px-7 bg-transparent border border-border-strong hover:border-accent/65 hover:bg-accent/5 hover:text-foreground transition-all duration-200 hover:-translate-y-0.5"
                >
                  {hero?.secondaryCta || (isEn ? "Get in Touch" : "ارتباط و همکاری")}
                </Button>
              </Link>
            </MotionFadeIn>

            {/* 5. Staggered Social Links */}
            <MotionFadeIn viewport={false} delay={0.32} duration={0.48} y={10} className="pt-1">
              <SocialLinks links={socialLinks} locale={locale} variant="hero" />
            </MotionFadeIn>
          </div>

          {/* Visual Column (Editorial Rectangular Portrait Frame) */}
          <div className="w-full lg:col-span-5 flex justify-center lg:justify-end">
            <HeroPortraitComposition locale={locale} variant="desktop" />
          </div>
        </div>
      </Container>
    </section>
  );
}

export default HeroSection;
