import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { SocialLinks } from "@/components/common/SocialLinks";
import { MotionFadeIn } from "@/components/motion";
import { HeroPortraitComposition } from "@/components/home/HeroPortraitComposition";
import { RotatingJobTitle } from "@/components/home/RotatingJobTitle";
import { resolveHeroRoles, splitHeroHeadline } from "@/components/home/heroTextUtils";
import { cn } from "@/lib/utils";

/**
 * Mobile-specific editorial Hero composition:
 * Portrait renders first inside a clean rectangular frame, bridged by a layered
 * eyebrow pill into the centered headline, role specialization, description, and CTAs.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 * @param {Array} [props.socialLinks] - Public social links from CMS
 * @param {Object|null} [props.profile=null] - Optional public CMS profile summary
 * @param {Object|null} [props.heroJobTitles=null] - CMS-managed Hero job titles config
 * @param {string} [props.className=""]
 */
export function HeroMobileView({
  dict,
  locale = "fa",
  socialLinks,
  profile = null,
  heroJobTitles = null,
  className = "",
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
    <div
      className={cn(
        "flex flex-col items-center text-center gap-4 lg:hidden max-w-sm sm:max-w-md mx-auto px-2 pt-2",
        className
      )}
    >
      {/* 1. Portrait First (Clean Rectangular Editorial Frame) */}
      <div className="w-full flex flex-col items-center">
        <HeroPortraitComposition locale={locale} variant="mobile" />

        {/* Tasteful Layered Eyebrow Pill Bridging Portrait & Content */}
        <MotionFadeIn
          viewport={false}
          delay={0.08}
          duration={0.42}
          y={8}
          className="-mt-5 relative z-20"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border-strong bg-surface-glass-elevated px-3.5 py-1.5 shadow-lg backdrop-blur-md">
            {isAvailable && (
              <span
                className="inline-block h-2 w-2 rounded-full bg-success animate-pulse ring-2 ring-success/20"
                aria-hidden="true"
              />
            )}
            <span className="text-[11px] font-semibold tracking-wide text-foreground">
              {eyebrowText}
            </span>
          </div>
        </MotionFadeIn>
      </div>

      {/* 2. Typography & Narrative Below Portrait */}
      <MotionFadeIn
        viewport={false}
        delay={0.14}
        duration={0.45}
        y={10}
        className="flex flex-col items-center gap-2.5 pt-1"
      >
        <h1
          className={cn(
            "font-editorial tracking-tight text-foreground whitespace-nowrap leading-[1.15] max-w-full",
            isEn
              ? "font-bold text-[clamp(1.75rem,8vw,2.35rem)] sm:text-4xl"
              : "font-extrabold text-[clamp(1.85rem,8.5vw,2.45rem)] sm:text-4xl"
          )}
        >
          <span>{primaryLine}</span>
          {accentLine && (
            <>
              {"\u00A0"}
              <span className="text-border-focus border-b-2 border-accent/70 pb-0.5">
                {accentLine}
              </span>
            </>
          )}
        </h1>

        <p className="text-sm sm:text-base font-semibold text-foreground/90 max-w-xs sm:max-w-md flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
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
          <p className="max-w-xs sm:max-w-md text-xs sm:text-sm leading-relaxed text-text-secondary px-1">
            {descriptionText}
          </p>
        )}
      </MotionFadeIn>

      {/* 3. Responsive Action CTAs */}
      <MotionFadeIn
        viewport={false}
        delay={0.2}
        duration={0.45}
        y={10}
        className="flex items-center justify-center gap-3 pt-1 w-full max-w-[340px] sm:max-w-sm mx-auto"
      >
        <Link href={projectsHref} className="flex-1">
          <Button
            variant="cyan"
            size="md"
            className="w-full rounded-xl text-xs sm:text-sm font-semibold px-3 py-2.5 shadow-[var(--glow-accent)]"
          >
            {hero?.primaryCta || (isEn ? "Explore Projects" : "مشاهده پروژه‌ها")}
          </Button>
        </Link>
        <Link href={contactHref} className="flex-1">
          <Button
            variant="outline"
            size="md"
            className="w-full rounded-xl bg-transparent border border-border-strong text-xs sm:text-sm font-semibold px-3 py-2.5 hover:border-accent/65 hover:bg-accent/5"
          >
            {hero?.secondaryCta || (isEn ? "Get in Touch" : "ارتباط و همکاری")}
          </Button>
        </Link>
      </MotionFadeIn>

      {/* 4. Social Links */}
      <MotionFadeIn viewport={false} delay={0.26} duration={0.45} y={8} className="pt-0.5">
        <SocialLinks links={socialLinks} locale={locale} variant="hero" className="justify-center" />
      </MotionFadeIn>
    </div>
  );
}

export default HeroMobileView;
