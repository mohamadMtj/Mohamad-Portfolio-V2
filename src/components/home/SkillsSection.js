import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

/**
 * Skills section with professional empty state (Server Component).
 *
 * @param {Object} props
 * @param {Object} props.dict - Persian locale dictionary
 * @param {Array} [props.skills=[]] - Optional skills catalog for future database wiring
 */
export function SkillsSection({ dict, skills = [] }) {
  const sectionDict = dict?.home?.skills;

  return (
    <section className="border-t border-border/50 py-16 sm:py-20">
      <Container className="flex flex-col gap-10">
        <SectionHeading
          eyebrow={sectionDict?.eyebrow}
          title={sectionDict?.title}
          description={sectionDict?.description}
          align="start"
        />

        {skills.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Future skills catalog mapping */}
          </div>
        ) : (
          <Card className="flex flex-col items-center justify-center p-12 text-center sm:p-16">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-elevated text-secondary">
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
                  d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V5.25a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 5.25v13.5A2.25 2.25 0 006.75 21z"
                />
              </svg>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground">
                {sectionDict?.emptyTitle}
              </h3>
              <Badge variant="secondary">
                {sectionDict?.emptyBadge || "به‌زودی"}
              </Badge>
            </div>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
              {sectionDict?.emptyDescription}
            </p>
          </Card>
        )}
      </Container>
    </section>
  );
}

export default SkillsSection;
