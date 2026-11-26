import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SocialLinks } from "@/components/common/SocialLinks";
import { MotionFadeIn } from "@/components/motion";
import { cn } from "@/lib/utils";

/**
 * Mobile-specific Hero composition implementing Concept 5:
 * Centered portrait surrounded by a futuristic 3D purple-blue halo,
 * orbital rings, layered circular lighting, and centered conversion CTAs.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 * @param {Array} [props.socialLinks] - Public social links from CMS
 * @param {string} [props.className=""]
 */
export function HeroMobileView({ dict, locale = "fa", socialLinks, className = "" }) {
  const hero = dict?.home?.hero;
  const isEn = locale === "en";
  const projectsHref = isEn ? "/en/projects" : "/projects";
  const contactHref = isEn ? "/en/contact" : "/contact";

  const altText = isEn
    ? "Mohamad Motaghi - Full-Stack Developer & AI Engineering Enthusiast"
    : "محمد متاجی - توسعه‌دهنده فول‌استک و علاقه‌مند به مهندسی هوش مصنوعی";

  return (
    <div
      className={cn(
        "flex flex-col items-center text-center gap-3.5 sm:gap-5 lg:hidden max-w-sm sm:max-w-md mx-auto px-2 select-none",
        className
      )}
    >
      {/* 1. Introduction Eyebrow Badge */}
      <MotionFadeIn viewport={false} duration={0.4} className="flex justify-center">
        <Badge variant="glow">
          <span
            className="h-1.5 w-1.5 rounded-full bg-success me-2 inline-block animate-pulse"
            aria-hidden="true"
          />
          <span>{hero?.eyebrow || (isEn ? "Engineering Portfolio" : "پورتفولیو تخصصی")}</span>
        </Badge>
      </MotionFadeIn>

      {/* 2. Concept 5: Centered Portrait with Futuristic 3D Halo */}
      <MotionFadeIn
        viewport={false}
        duration={0.4}
        className="relative mx-auto mt-14 sm:mt-16 mb-2 flex items-end justify-center w-full"
      >
        {/* Layered Circular Atmospheric Lighting */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[220px] w-[220px] sm:h-[250px] sm:w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-tr from-primary/25 via-secondary/20 to-accent/25 blur-2xl"
          aria-hidden="true"
        />

        {/* Outer Orbital Ring with Glowing Accent Nodes */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[210px] w-[210px] sm:h-[235px] sm:w-[235px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-primary/25"
          aria-hidden="true"
        >
          <span
            className="absolute top-[8%] right-[15%] h-2 w-2 rounded-full bg-accent glow-subtle-cyan"
            aria-hidden="true"
          />
          <span
            className="absolute bottom-[14%] left-[10%] h-1.5 w-1.5 rounded-full bg-primary glow-subtle-violet"
            aria-hidden="true"
          />
        </div>

        {/* Secondary Inner Concentric Ring */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[195px] w-[195px] sm:h-[215px] sm:w-[215px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-accent/25"
          aria-hidden="true"
        />

        {/* Geometric Accents: Dotted Matrix and Tech Markers */}
        <div
          className={cn(
            "pointer-events-none absolute -top-1 grid grid-cols-3 gap-1.5 opacity-35",
            isEn ? "-right-2" : "-left-2"
          )}
          aria-hidden="true"
        >
          {Array.from({ length: 9 }).map((_, i) => (
            <span
              key={i}
              className={cn("h-1 w-1 rounded-full", i % 2 === 0 ? "bg-accent" : "bg-primary")}
            />
          ))}
        </div>
        <div
          className={cn(
            "pointer-events-none absolute top-4 font-mono text-xs text-border-focus/80 select-none",
            isEn ? "-left-2" : "-right-2"
          )}
          aria-hidden="true"
        >
          +
        </div>
        <div
          className={cn(
            "pointer-events-none absolute bottom-10 font-mono text-xs text-primary/65 select-none",
            isEn ? "-right-2" : "-left-2"
          )}
          aria-hidden="true"
        >
          ◇
        </div>

        {/* 3D Halo Sphere with Dimensional Specular Lighting */}
        <div
          className="relative z-10 h-[175px] w-[175px] sm:h-[200px] sm:w-[200px] rounded-full bg-halo-gradient overflow-hidden"
          aria-hidden="true"
        >
          {/* Inner Highlight Ring & 3D Specular Sheen */}
          <div className="absolute inset-0 rounded-full border-2 border-border-highlight" />
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_35%,rgba(255,255,255,0.22),transparent_65%)]" />
          <div className="absolute inset-0 rounded-full bg-gradient-to-b from-transparent via-transparent to-black/25" />
        </div>

        {/* Real Cutout Portrait with 3D Head Breakout Effect */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 z-20 w-[175px] sm:w-[200px] -translate-x-1/2 flex justify-center">
          <Image
            src="/images/profile.webp"
            alt={altText}
            width={652}
            height={1068}
            priority
            sizes="200px"
            className="h-[225px] sm:h-[255px] w-auto object-contain portrait-shadow [mask-image:linear-gradient(to_bottom,black_84%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,black_84%,transparent_100%)]"
          />
        </div>

        {/* Floating Role Pill Badge */}
        <div className="absolute -bottom-3 z-30 flex items-center gap-1.5 rounded-full border border-border-strong bg-surface-glass-elevated px-3 py-1 shadow-lg backdrop-blur-md glow-subtle-cyan">
          <span
            className="inline-block h-2 w-2 rounded-full bg-success animate-pulse ring-4 ring-success/20"
            aria-hidden="true"
          />
          <span
            className="text-[11px] font-semibold tracking-tight text-foreground font-mono"
            dir={isEn ? "ltr" : "rtl"}
          >
            {isEn ? "Full-Stack + AI" : "فول‌استک + هوش مصنوعی"}
          </span>
        </div>
      </MotionFadeIn>

      {/* 3. Typography & Narrative (Centered for Mobile) */}
      <MotionFadeIn
        viewport={false}
        duration={0.4}
        className="flex flex-col items-center gap-2 pt-1"
      >
        <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground leading-tight">
          {hero?.title || (isEn ? "Mohamad Motaghi" : "محمد متاجی")}
        </h1>
        <p className="text-sm sm:text-base font-medium text-transparent bg-clip-text bg-gradient-to-r from-primary via-hover to-border-focus max-w-xs sm:max-w-md">
          {hero?.subtitle ||
            (isEn
              ? "Full-Stack Developer | AI Engineering Enthusiast"
              : "توسعه‌دهنده فول‌استک | علاقه‌مند به مهندسی هوش مصنوعی")}
        </p>
        <p className="max-w-xs sm:max-w-md text-xs sm:text-sm leading-relaxed text-text-secondary px-1">
          {hero?.description}
        </p>
      </MotionFadeIn>

      {/* 4. Action CTAs (Side-by-side on mobile, zero overflow) */}
      <MotionFadeIn
        viewport={false}
        duration={0.4}
        className="flex items-center justify-center gap-2.5 sm:gap-3 pt-1 w-full max-w-[320px] sm:max-w-sm mx-auto"
      >
        <Link href={projectsHref} className="flex-1">
          <Button variant="glow" size="md" className="w-full text-xs font-semibold px-2.5 py-2">
            {hero?.primaryCta || (isEn ? "Explore Projects" : "مشاهده پروژه‌ها")}
          </Button>
        </Link>
        <Link href={contactHref} className="flex-1">
          <Button variant="outline" size="md" className="w-full text-xs font-semibold px-2.5 py-2">
            {hero?.secondaryCta || (isEn ? "Get in Touch" : "ارتباط و همکاری")}
          </Button>
        </Link>
      </MotionFadeIn>

      {/* 5. Social Links */}
      <MotionFadeIn viewport={false} duration={0.4} className="pt-0.5">
        <SocialLinks links={socialLinks} locale={locale} variant="hero" className="justify-center" />
      </MotionFadeIn>
    </div>
  );
}

export default HeroMobileView;
