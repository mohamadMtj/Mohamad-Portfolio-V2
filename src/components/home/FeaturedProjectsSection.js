import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";
import { MotionFadeIn } from "@/components/motion";

/**
 * Featured Projects section with horizontal three-card composition on desktop (Server Component).
 * Displays up to 3 published and featured CMS projects with real cover images, titles,
 * concise descriptions, technology tags, and links to project detail pages.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {Array} [props.projects=[]] - Array of normalized public project DTOs
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 */
export function FeaturedProjectsSection({
  dict,
  projects = [],
  locale = "fa",
}) {
  const sectionDict = dict?.home?.projects;
  const isEn = locale === "en";
  const projectsHref = isEn ? "/en/projects" : "/projects";
  const displayProjects = (projects || []).slice(0, 3);

  return (
    <section className="border-t border-border/60 py-14 sm:py-20 relative">
      <Container className="flex flex-col gap-8 sm:gap-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <SectionHeading
            eyebrow={sectionDict?.eyebrow}
            title={sectionDict?.title}
            description={sectionDict?.description}
            align="start"
          />
          <Link
            href={projectsHref}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-accent/55 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            <span>{isEn ? "All Projects" : "همه پروژه‌ها"}</span>
            <span className="font-mono rtl:rotate-180" aria-hidden="true">
              &rarr;
            </span>
          </Link>
        </div>

        {displayProjects.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayProjects.map((project, idx) => {
              const title = project.title || project.slug;
              const description = project.shortDescription || "";
              const techList =
                project.technologies
                  ?.map((pt) => pt.name || pt.technology?.name)
                  .filter(Boolean) || [];
              const detailHref = isEn
                ? `/en/projects/${project.slug}`
                : `/projects/${project.slug}`;

              return (
                <MotionFadeIn
                  key={project.id || project.slug}
                  delay={idx * 0.08}
                  className="h-full"
                >
                  <article className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-all duration-200 hover:border-accent/55 hover:shadow-md">
                    <div>
                      {/* Cover Image */}
                      <Link
                        href={detailHref}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="block aspect-video overflow-hidden border-b border-border/70 bg-surface-elevated"
                      >
                        {project.coverImage?.url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={project.coverImage.url}
                            alt={project.coverImage.altText || title}
                            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-text-muted">
                            {title}
                          </div>
                        )}
                      </Link>

                      <div className="p-5 sm:p-6 pb-0">
                        {project.category?.name && (
                          <p className="mb-1.5 text-xs font-semibold tracking-wide text-accent ltr:font-mono rtl:font-fa rtl:tracking-normal">
                            {project.category.name}
                          </p>
                        )}

                        <h3 className="text-lg font-bold tracking-tight text-foreground">
                          <Link
                            href={detailHref}
                            className="rounded transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                          >
                            {title}
                          </Link>
                        </h3>

                        {description && (
                          <p className="mt-2 text-sm leading-relaxed text-text-secondary line-clamp-3">
                            {description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 p-5 sm:p-6 pt-4 border-t border-border/60">
                      {techList.length > 0 && (
                        <div className="mb-4 flex flex-wrap gap-1.5">
                          {techList.map((tech, techIdx) => (
                            <Badge key={techIdx} variant="tech">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2.5">
                        <Link
                          href={detailHref}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                        >
                          <span>{isEn ? "View Case Study" : "مشاهده پروژه"}</span>
                          <span className="font-mono rtl:rotate-180" aria-hidden="true">
                            &rarr;
                          </span>
                        </Link>

                        {project.demoUrl && (
                          <a
                            href={project.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                          >
                            <span>{isEn ? "Live" : "دمو"}</span>
                            <span aria-hidden="true">↗</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                </MotionFadeIn>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface p-10 text-center">
            <h3 className="text-base font-bold text-foreground sm:text-lg">
              {sectionDict?.emptyTitle ||
                (isEn ? "Featured Projects in Preparation" : "پروژه‌های برگزیده در حال آماده‌سازی")}
            </h3>
            <p className="mt-2 max-w-md text-sm text-text-secondary">
              {sectionDict?.emptyDescription ||
                (isEn
                  ? "Selected software engineering projects will appear here once published."
                  : "پروژه‌های منتخب مهندسی نرم‌افزار پس از انتشار در این بخش نمایش داده می‌شوند.")}
            </p>
            <Link
              href={projectsHref}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-accent/55 hover:text-accent"
            >
              <span>{sectionDict?.emptyAction || (isEn ? "View Projects Archive" : "مشاهده آرشیو پروژه‌ها")}</span>
              <span className="font-mono rtl:rotate-180" aria-hidden="true">
                &rarr;
              </span>
            </Link>
          </div>
        )}
      </Container>
    </section>
  );
}

export default FeaturedProjectsSection;
