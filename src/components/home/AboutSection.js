import { Container } from "@/components/ui/Container";
import { MotionFadeIn } from "@/components/motion";
import { buildGmailComposeUrl, sanitizePublicEmail } from "@/lib/email";
import { AboutStatsGrid } from "@/components/home/AboutStatsGrid";
import { AboutHairlineReveal } from "@/components/home/AboutHairlineReveal";
import { AboutTypographicMotif } from "@/components/home/AboutTypographicMotif";
import {
  localizeAboutLocation,
  resolveAboutFocusPillars,
  splitAboutHeadline,
} from "@/components/home/aboutEditorialUtils";
import { cn } from "@/lib/utils";

/**
 * Creative Editorial — Typography-Driven Personal Brand design for `#about`.
 *
 * Uses typography, asymmetric editorial composition, the `MTJ` monogram sculpture,
 * large unboxed statistics, numbered focus pillars, and a crisp direct-email CTA
 * without any portrait image, nested card boxes, or availability claims.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale] - Active locale
 * @param {Object|null} [props.profile=null] - Published CMS profile summary
 * @param {Array<{value: number|string, label: string, kind?: string}>} [props.stats=[]] - Real computable CMS stats
 * @param {string|null} [props.resumeUrl=null] - Optional valid resume/CV URL
 */
export function AboutSection({
  dict,
  locale,
  profile = null,
  stats = [],
  resumeUrl = null,
}) {
  const about = dict?.home?.about;
  const resolvedLocale =
    locale || (dict?.languageSwitcher?.targetLocale === "fa" ? "en" : "fa");
  const isFa = resolvedLocale === "fa";

  const validEmail = sanitizePublicEmail(profile?.email);
  const gmailHref = buildGmailComposeUrl(validEmail);
  const displayLocation = localizeAboutLocation(profile?.location, isFa);
  const hasResume = typeof resumeUrl === "string" && resumeUrl.trim().length > 0;

  const rawHeadline = profile?.bio || about?.title || "";
  const { leadLine, accentLine } = splitAboutHeadline(rawHeadline, isFa);

  const leadParagraph = about?.lead || "";
  const secondaryParagraph = about?.paragraph1 || about?.paragraph2 || "";
  const focusPillars = resolveAboutFocusPillars(about, isFa);
  const displayStats = Array.isArray(stats) ? stats.slice(0, 4) : [];

  return (
    <section
      id="about"
      className="relative overflow-x-clip border-t border-b border-border/60 py-14 sm:py-20 lg:py-20"
    >
      <Container className={cn("relative flex flex-col gap-10 sm:gap-12 lg:gap-12", isFa && "font-fa")}>
        {/* A. EDITORIAL MASTHEAD */}
        <MotionFadeIn className="flex flex-col gap-5 sm:gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2.5">
              <span
                className={cn(
                  "text-xs font-semibold text-primary",
                  isFa ? "font-fa" : "font-mono"
                )}
              >
                {isFa ? "۰۱" : "01"}
              </span>
              <span className="h-[2px] w-5 bg-accent" aria-hidden="true" />
              <span
                className={cn(
                  "text-xs font-semibold text-primary",
                  isFa ? "font-fa" : "font-mono uppercase tracking-[0.22em]"
                )}
              >
                {about?.eyebrow || (isFa ? "درباره من" : "About Me")}
              </span>
            </div>

            <span
              className={cn(
                "text-[11px] font-medium text-muted",
                isFa ? "font-fa" : "font-mono uppercase tracking-[0.2em]"
              )}
            >
              {isFa ? "پروفایل مهندسی" : "EDITORIAL PROFILE"}
            </span>
          </div>

          {leadLine && (
            <h2
              className={cn(
                "max-w-[20ch] text-foreground [text-wrap:balance]",
                isFa
                  ? "font-fa text-[1.95rem] font-extrabold leading-[1.32] tracking-normal sm:text-[2.65rem] lg:text-[3.35rem]"
                  : "font-editorial text-[2.35rem] font-bold leading-[1.04] tracking-[-0.025em] sm:text-[3.25rem] lg:text-[4rem]"
              )}
            >
              <span>{leadLine}</span>
              {accentLine && (
                <>
                  {" "}
                  <span
                    className={cn(
                      "text-primary",
                      isFa
                        ? "inline-block border-b-2 border-accent/80 pb-0.5 font-bold"
                        : "italic font-normal"
                    )}
                  >
                    {accentLine}
                  </span>
                </>
              )}
            </h2>
          )}

          <AboutHairlineReveal delay={0.05} />
        </MotionFadeIn>

        {/* B & C. ASYMMETRIC BIOGRAPHY + MTJ TYPOGRAPHIC BRAND COMPOSITION */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Mobile intentional order: MTJ Brand Motif leads as a poster emblem above prose, then settles on End on lg+ */}
          <MotionFadeIn
            delay={0.08}
            className="order-1 lg:order-2 lg:col-span-5"
          >
            <AboutTypographicMotif
              isFa={isFa}
              fullName={profile?.fullName}
              roleTitle={profile?.title}
              location={displayLocation}
            />
          </MotionFadeIn>

          {/* Editorial Biography & Optional Resume */}
          <MotionFadeIn
            delay={0.12}
            className="order-2 flex flex-col items-start gap-6 text-start lg:order-1 lg:col-span-7"
          >
            {leadParagraph && (
              <p
                className={cn(
                  "max-w-[46ch] text-lg font-medium leading-[1.68] text-foreground sm:text-xl lg:text-[22px]",
                  isFa && "font-fa leading-[1.8]"
                )}
              >
                {leadParagraph}
              </p>
            )}

            {secondaryParagraph && (
              <p
                className={cn(
                  "max-w-[54ch] text-sm leading-[1.85] text-text-secondary sm:text-base",
                  isFa && "font-fa font-normal"
                )}
              >
                {secondaryParagraph}
              </p>
            )}

            {hasResume && (
              <div className="pt-1">
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 border-b border-border-strong pb-1 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <span>{isFa ? "دریافت رزومه" : "Download Resume"}</span>
                  <svg
                    className="h-4 w-4 text-primary rtl:-scale-x-100"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25"
                    />
                  </svg>
                </a>
              </div>
            )}
          </MotionFadeIn>
        </div>

        {/* D. LARGE INTEGRATED EDITORIAL STATISTICS */}
        {displayStats.length > 0 && (
          <MotionFadeIn delay={0.14}>
            <AboutStatsGrid stats={displayStats} isFa={isFa} />
          </MotionFadeIn>
        )}

        {/* E. REFINED 3-COLUMN EDITORIAL FOCUS AREAS (NO CARDS) */}
        {focusPillars.length > 0 && (
          <MotionFadeIn delay={0.16} className="flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "text-xs font-semibold text-primary",
                  isFa ? "font-fa" : "font-mono uppercase tracking-[0.2em]"
                )}
              >
                {isFa ? "حوزه‌های تمرکز فنی" : "Core Focus Areas"}
              </span>
              <span className="h-px flex-1 bg-border/60" aria-hidden="true" />
            </div>

            <ol className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
              {focusPillars.map((pillar) => (
                <li key={pillar.index} className="flex flex-col items-start gap-2.5 text-start">
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className={cn(
                        "text-xl font-bold text-primary sm:text-2xl",
                        isFa ? "font-fa" : "font-editorial italic"
                      )}
                    >
                      {pillar.index}
                    </span>
                    <span className="h-[2px] w-4 bg-accent" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold leading-snug text-foreground sm:text-[17px]">
                    {pillar.title}
                  </h3>
                  {pillar.summary && (
                    <p className="max-w-[36ch] text-sm leading-[1.75] text-text-secondary">
                      {pillar.summary}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </MotionFadeIn>
        )}

        {/* F. EDITORIAL DIRECT EMAIL CTA */}
        {validEmail && (
          <MotionFadeIn
            delay={0.18}
            className="flex flex-col items-start justify-between gap-4 border-t border-border/70 pt-8 sm:flex-row sm:items-center"
          >
            <span
              className={cn(
                "text-xs font-semibold text-text-secondary",
                isFa ? "font-fa" : "font-mono uppercase tracking-[0.18em]"
              )}
            >
              {isFa ? "گفت‌وگو و ارتباط مستقیم" : "Direct Correspondence"}
            </span>

            <a
              href={gmailHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={
                isFa
                  ? `برای ارتباط مستقیم ایمیل بزنید: ${validEmail}`
                  : `Send a direct email to ${validEmail}`
              }
              className="group flex min-h-[56px] w-full items-center justify-between gap-4 rounded-2xl border border-border/85 bg-surface/80 px-4 py-3 transition-all duration-200 hover:border-accent/75 hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto sm:px-5 sm:py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-surface-elevated text-primary transition-colors duration-200 group-hover:border-accent/60 group-hover:bg-accent-muted/60"
                  aria-hidden="true"
                >
                  <svg
                    className="h-[18px] w-[18px]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.75}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                    />
                  </svg>
                </span>

                <div className="flex min-w-0 flex-col items-start gap-0.5 text-start">
                  <span
                    dir="ltr"
                    className={cn(
                      "relative inline-block max-w-full text-[13.5px] font-semibold tracking-tight text-foreground transition-colors duration-200 group-hover:text-primary sm:text-base [overflow-wrap:anywhere]",
                      "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-300 group-hover:after:scale-x-100"
                    )}
                  >
                    {validEmail}
                  </span>
                  <span className="text-[11px] font-medium text-text-secondary sm:text-xs">
                    {isFa ? "برای ارتباط مستقیم ایمیل بزنید" : "Send a direct email"}
                  </span>
                </div>
              </div>

              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-primary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                aria-hidden="true"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.85}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25"
                  />
                </svg>
              </span>
            </a>
          </MotionFadeIn>
        )}
      </Container>
    </section>
  );
}

export default AboutSection;
