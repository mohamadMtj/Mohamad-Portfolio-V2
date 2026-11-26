import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SafeContent } from "@/components/projects/SafeContent";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";

/**
 * Format a date range into a localized display string.
 *
 * @param {string|Date} startDate
 * @param {string|Date|null} endDate
 * @param {boolean} isOngoing
 * @param {string} locale
 * @param {string} ongoingLabel
 * @returns {string|null}
 */
function formatDateRange(startDate, endDate, isOngoing, locale, ongoingLabel) {
  if (!startDate) return null;

  try {
    const start = new Date(startDate);
    const startStr = new Intl.DateTimeFormat(
      locale === "fa" ? "fa-IR" : "en-US",
      { year: "numeric", month: "short" }
    ).format(start);

    if (isOngoing) {
      return `${startStr} — ${ongoingLabel}`;
    }

    if (endDate) {
      const end = new Date(endDate);
      const endStr = new Intl.DateTimeFormat(
        locale === "fa" ? "fa-IR" : "en-US",
        { year: "numeric", month: "short" }
      ).format(end);
      return `${startStr} — ${endStr}`;
    }

    return startStr;
  } catch {
    return null;
  }
}

/**
 * Full Case Study Project Detail View (Server Component).
 *
 * @param {Object} props
 * @param {Object} props.project - Normalized public Project DTO from projects.service.js
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Active route locale
 */
export function ProjectDetailView({ project, dict, locale = "fa" }) {
  const t = dict?.projectDetail;
  const isRtl = locale === "fa";
  const homeHref = locale === "en" ? "/en" : "/";
  const projectsHref = locale === "en" ? "/en/projects" : "/projects";

  const timeline = formatDateRange(
    project.startDate,
    project.endDate,
    project.isOngoing,
    locale,
    t?.ongoing || (isRtl ? "در حال توسعه" : "Ongoing")
  );

  return (
    <article className="flex flex-col gap-10 lg:gap-14">
      {/* Dynamic Language Switcher Override */}
      <SetAlternateHref href={project.alternateLocaleUrl} />

      {/* Breadcrumb Navigation & Back Link */}
      <div className="flex flex-col gap-4">
        <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-muted">
          <ol className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <li>
              <Link
                href={homeHref}
                className="hover:text-foreground transition-colors"
              >
                {t?.breadcrumbHome || (isRtl ? "خانه" : "Home")}
              </Link>
            </li>
            <li aria-hidden="true">
              <svg
                className="h-3.5 w-3.5 text-muted/60 rtl:rotate-180"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </li>
            <li>
              <Link
                href={projectsHref}
                className="hover:text-foreground transition-colors"
              >
                {t?.breadcrumbProjects || (isRtl ? "پروژه‌ها" : "Projects")}
              </Link>
            </li>
            <li aria-hidden="true">
              <svg
                className="h-3.5 w-3.5 text-muted/60 rtl:rotate-180"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </li>
            <li
              className="text-foreground font-medium truncate max-w-[200px] sm:max-w-xs"
              aria-current="page"
            >
              {project.title}
            </li>
          </ol>
        </nav>

        <div>
          <Link
            href={projectsHref}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-muted hover:text-foreground transition-colors group"
          >
            <svg
              className="h-4 w-4 rtl:rotate-180 transition-transform group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
              />
            </svg>
            <span>{t?.backToProjects || (isRtl ? "بازگشت به پروژه‌ها" : "Back to Projects")}</span>
          </Link>
        </div>
      </div>

      {/* Hero Header Section */}
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {project.category?.name && (
            <Badge variant="glow" className="text-xs px-3 py-1 font-semibold">
              {project.category.name}
            </Badge>
          )}
          {timeline && (
            <span className="text-xs text-muted flex items-center gap-1 ltr:font-mono rtl:font-fa">
              <span>•</span>
              <span>{timeline}</span>
            </span>
          )}
        </div>

        {/* The single semantic <h1> for the page */}
        <h1 className="font-editorial text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          {project.title}
        </h1>

        {project.shortDescription && (
          <p className="max-w-3xl text-base leading-relaxed text-muted sm:text-lg">
            {project.shortDescription}
          </p>
        )}

        {/* Action Links (Live Demo / GitHub) */}
        {(project.demoUrl || project.githubUrl) && (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer select-none items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground glow-subtle-violet transition-all duration-200 hover:bg-primary-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span>{t?.liveDemo || (isRtl ? "مشاهده دمو زنده" : "Live Demo")}</span>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                  />
                </svg>
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer select-none items-center justify-center gap-2 rounded-xl border border-border/80 bg-surface-glass backdrop-blur-sm px-5 py-2.5 text-sm font-medium text-foreground transition-all duration-200 hover:border-primary/50 hover:bg-surface-elevated active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <svg
                  className="h-4 w-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                  />
                </svg>
                <span>{t?.sourceCode || (isRtl ? "کد منبع در گیت‌هاب" : "Source Code")}</span>
              </a>
            )}
          </div>
        )}
      </header>

      {/* Featured Cover Image */}
      {project.coverImage?.url && (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={project.coverImage.url}
            alt={project.coverImage.altText || project.title}
            className="w-full max-h-[520px] object-cover"
            loading="lazy"
          />
        </div>
      )}

      {/* Technologies Section */}
      {project.technologies && project.technologies.length > 0 && (
        <section className="flex flex-col gap-4 border-t border-border/60 pt-8">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t?.technologies || (isRtl ? "فناوری‌ها و ابزارها" : "Technologies & Tools")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <Badge
                key={tech.id || tech.name}
                variant="tech"
                className="px-3 py-1 text-xs sm:text-sm font-medium"
              >
                {tech.name}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {/* Overview & Case Study Content */}
      {project.fullContent && (
        <section className="flex flex-col gap-6 border-t border-border/60 pt-8">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t?.overview || (isRtl ? "مرور کلی و شرح پروژه" : "Overview & Case Study")}
          </h2>
          <div className="rounded-2xl border border-border/60 bg-surface-glass backdrop-blur-sm p-6 sm:p-8 shadow-sm">
            <SafeContent content={project.fullContent} />
          </div>
        </section>
      )}

      {/* Gallery Section */}
      {project.gallery && project.gallery.length > 0 && (
        <section className="flex flex-col gap-6 border-t border-border/60 pt-8">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t?.gallery || (isRtl ? "تصاویر و پیش‌نمایش‌ها" : "Gallery & Previews")}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {project.gallery.map((item, idx) => (
              <Card key={idx} variant="glass" className="overflow-hidden p-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt={item.altText || `${project.title} - ${idx + 1}`}
                  className="w-full h-auto object-cover max-h-[360px]"
                  loading="lazy"
                />
                {item.caption && (
                  <div className="border-t border-border p-3 text-xs text-muted">
                    {item.caption}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Previous / Next Project Navigation Pager */}
      {(project.previousProject || project.nextProject) && (
        <nav
          aria-label="Project navigation"
          className="mt-6 border-t border-border pt-8 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {project.previousProject ? (
            <Link
              href={`${projectsHref}/${project.previousProject.slug}`}
              className="group flex flex-col p-4 rounded-xl border border-border/70 bg-surface-glass backdrop-blur-sm hover:bg-surface-elevated hover:border-primary/50 transition-all duration-200"
            >
              <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                <svg
                  className="h-3.5 w-3.5 rtl:rotate-180 transition-transform group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                  />
                </svg>
                <span>
                  {t?.previousProject || (isRtl ? "پروژه قبلی" : "Previous Project")}
                </span>
              </span>
              <span className="mt-1 text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                {project.previousProject.title}
              </span>
            </Link>
          ) : (
            <div className="hidden sm:block" />
          )}

          {project.nextProject ? (
            <Link
              href={`${projectsHref}/${project.nextProject.slug}`}
              className="group flex flex-col items-end sm:text-end p-4 rounded-xl border border-border/70 bg-surface-glass backdrop-blur-sm hover:bg-surface-elevated hover:border-primary/50 transition-all duration-200"
            >
              <span className="text-xs font-medium text-muted flex items-center gap-1.5">
                <span>
                  {t?.nextProject || (isRtl ? "پروژه بعدی" : "Next Project")}
                </span>
                <svg
                  className="h-3.5 w-3.5 rtl:rotate-180 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                  />
                </svg>
              </span>
              <span className="mt-1 text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                {project.nextProject.title}
              </span>
            </Link>
          ) : (
            <div className="hidden sm:block" />
          )}
        </nav>
      )}
    </article>
  );
}

export default ProjectDetailView;