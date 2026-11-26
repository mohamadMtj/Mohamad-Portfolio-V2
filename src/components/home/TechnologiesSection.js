import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { MotionFadeIn } from "@/components/motion";

/**
 * Renders a restrained domain/discipline SVG icon based on CMS category slug.
 * Intentionally avoids programming-language or framework brand logos.
 *
 * @param {Object} props
 * @param {string} [props.slug=""]
 * @param {string} [props.className="h-6 w-6"]
 */
function DomainIcon({ slug = "", className = "h-6 w-6" }) {
  const key = String(slug || "").toLowerCase();

  if (key.includes("frontend") || key.includes("ui")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <path strokeLinecap="round" d="M3 9h18M9 9v11" />
      </svg>
    );
  }

  if (key.includes("backend") || key.includes("api") || key.includes("server")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <rect x="3" y="4" width="18" height="6.5" rx="2" />
        <rect x="3" y="13.5" width="18" height="6.5" rx="2" />
        <path strokeLinecap="round" d="M7 7.25h.01M7 16.75h.01M11 7.25h6M11 16.75h6" />
      </svg>
    );
  }

  if (key.includes("database") || key.includes("data")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <ellipse cx="12" cy="6" rx="8" ry="3" />
        <path d="M4 6v6c0 1.657 3.582 3 8 3s8-1.343 8-3V6" />
        <path d="M4 12v6c0 1.657 3.582 3 8 3s8-1.343 8-3v-6" />
      </svg>
    );
  }

  if (key.includes("devops") || key.includes("infra") || key.includes("cloud")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
      </svg>
    );
  }

  if (key.includes("network")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path strokeLinecap="round" d="M3.6 9h16.8M3.6 15h16.8" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
      </svg>
    );
  }

  if (key.includes("tool")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085"
        />
      </svg>
    );
  }

  if (key.includes("ai") || key.includes("ml") || key.includes("intel")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v3m0 12v3m9-9h-3M6 12H3m15.364-6.364l-2.121 2.121M8.757 15.243l-2.121 2.121m12.728 0l-2.121-2.121M8.757 8.757L6.636 6.636" />
        <circle cx="12" cy="12" r="3.5" />
      </svg>
    );
  }

  // Default: Technical domain / programming concepts icon (brackets)
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
    </svg>
  );
}

/**
 * Technical Domains / Areas of Expertise section for the homepage (Server Component).
 * Appears immediately before the Skills section, using published CMS skill-category
 * domains with domain icons, titles, and optional CMS descriptions.
 * Intentionally excludes individual programming-language/tool logos and percentages.
 *
 * @param {Object} props
 * @param {Array<{slug?: string, name: string, description?: string|null}>} [props.domains=[]]
 * @param {"fa"|"en"} [props.locale="fa"]
 */
export function TechnologiesSection({ domains = [], locale = "fa" }) {
  const isEn = locale === "en";
  const items = Array.isArray(domains) ? domains.filter((d) => d?.name) : [];

  return (
    <section
      id="domains"
      className="border-t border-border/60 py-14 sm:py-20 relative"
    >
      <Container className="flex flex-col gap-8 sm:gap-10">
        <SectionHeading
          eyebrow={isEn ? "AREAS OF EXPERTISE" : "حوزه‌های تخصصی"}
          title={isEn ? "Technical Domains" : "حوزه‌های فنی و تخصصی"}
          description={
            isEn
              ? "Core engineering disciplines across the software development lifecycle."
              : "حوزه‌های تخصصی مهندسی نرم‌افزار در توسعه و معماری سیستم‌ها."
          }
          align="start"
        />

        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((domain, idx) => (
              <MotionFadeIn
                key={domain.slug || domain.name}
                delay={Math.min(idx * 0.05, 0.25)}
                className="h-full"
              >
                <article className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-border/85 bg-surface p-5 sm:p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/60 hover:bg-surface-elevated motion-reduce:hover:translate-y-0">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-surface-elevated text-accent transition-colors group-hover:border-accent/50">
                      <DomainIcon slug={domain.slug || domain.name} className="h-5 w-5" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <h3 className="text-sm sm:text-base font-bold tracking-tight text-foreground leading-snug">
                        {domain.name}
                      </h3>
                      {domain.description && (
                        <p className="text-xs leading-relaxed text-text-secondary">
                          {domain.description}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              </MotionFadeIn>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-sm text-text-muted">
              {isEn
                ? "Technical domain categories are not published in the CMS yet."
                : "حوزه‌های تخصصی هنوز در سیستم مدیریت محتوا منتشر نشده‌اند."}
            </p>
          </div>
        )}
      </Container>
    </section>
  );
}

export default TechnologiesSection;
