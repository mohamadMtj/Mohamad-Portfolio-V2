import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

/**
 * Shared projects grid component (Server Component).
 * Renders a responsive grid of project cards or a polished empty state.
 *
 * @param {Object} props
 * @param {Array} [props.projects=[]] - Array of project objects conforming to Prisma Project contract
 * @param {Object} props.dict - Locale dictionary containing projectsPage namespace
 */
export function ProjectsGrid({ projects = [], dict }) {
  const pageDict = dict?.projectsPage;

  if (!projects || projects.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center p-12 text-center sm:p-16">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface-elevated text-primary shadow-sm">
          <svg
            className="h-7 w-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z"
            />
          </svg>
        </div>
        <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {pageDict?.emptyTitle}
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
          {pageDict?.emptyDescription}
        </p>
        <div className="mt-6">
          <a
            href="https://github.com/mohamadMtj"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer select-none items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-surface-hover active:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {pageDict?.emptyAction}
          </a>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => {
        const title =
          project.title ||
          project.translations?.[0]?.title ||
          project.slug;
        const description =
          project.shortDescription ||
          project.translations?.[0]?.shortDescription ||
          "";
        const techList =
          project.technologies?.map(
            (pt) => pt.technology?.name || pt.name
          ) || [];

        return (
          <Card
            key={project.id || project.slug}
            hover
            className="flex flex-col justify-between p-6"
          >
            <div>
              <h2 className="text-lg font-bold text-foreground">
                {title}
              </h2>
              {description && (
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {description}
                </p>
              )}
            </div>

            <div className="mt-6 border-t border-border/50 pt-4">
              {techList.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {techList.map((tech, idx) => (
                    <Badge key={idx} variant="muted">
                      {tech}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-3">
                {project.demoUrl && (
                  <a
                    href={project.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex cursor-pointer select-none items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-foreground shadow-sm transition-colors duration-150 hover:bg-primary-hover active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    Demo
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex cursor-pointer select-none items-center justify-center gap-1.5 rounded-lg border border-border bg-transparent px-3 py-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-surface-hover active:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    GitHub
                  </a>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export default ProjectsGrid;
