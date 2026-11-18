import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

/**
 * Featured Projects section with professional empty state (Server Component).
 *
 * @param {Object} props
 * @param {Object} props.dict - Persian locale dictionary
 * @param {Array} [props.projects=[]] - Optional projects list for future database wiring
 */
export function FeaturedProjectsSection({ dict, projects = [] }) {
  const sectionDict = dict?.home?.projects;

  return (
    <section className="border-t border-border/50 py-16 sm:py-20">
      <Container className="flex flex-col gap-10">
        <SectionHeading
          eyebrow={sectionDict?.eyebrow}
          title={sectionDict?.title}
          description={sectionDict?.description}
          align="start"
        />

        {projects.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Future projects list mapping */}
          </div>
        ) : (
          <Card className="flex flex-col items-center justify-center p-12 text-center sm:p-16">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-elevated text-primary">
              <svg
                className="h-6 w-6"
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
            <h3 className="mt-4 text-lg font-semibold text-foreground">
              {sectionDict?.emptyTitle}
            </h3>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
              {sectionDict?.emptyDescription}
            </p>
            <div className="mt-6">
              <a
                href="https://github.com/mohamadMtj"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="md">
                  {sectionDict?.emptyAction}
                </Button>
              </a>
            </div>
          </Card>
        )}
      </Container>
    </section>
  );
}

export default FeaturedProjectsSection;
