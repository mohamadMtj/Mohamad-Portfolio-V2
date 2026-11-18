import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

/**
 * Reusable Skills Catalog Component (Server Component).
 * Renders categorized skill sections with optional proficiency indicators,
 * or a polished empty state.
 *
 * @param {Object} props
 * @param {Object} props.catalog - Normalized public catalog DTO from skills.service.js
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Active locale
 */
export function SkillsCatalog({ catalog, dict, locale = "fa" }) {
  const t = dict?.skillsPage;
  const isFa = locale === "fa";
  const categories = catalog?.categories || [];

  if (categories.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center p-12 text-center sm:p-16">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface-elevated text-secondary shadow-sm">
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
              d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V5.25a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 5.25v13.5A2.25 2.25 0 006.75 21z"
            />
          </svg>
        </div>

        <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {t?.emptyTitle}
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
          {t?.emptyDescription}
        </p>

        <div className="mt-6">
          <a
            href="https://github.com/mohamadMtj"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex cursor-pointer select-none items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-4 py-2 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-surface-hover active:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {t?.emptyAction}
          </a>
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      {categories.map((category) => (
        <section key={category.slug} className="flex flex-col gap-6">
          <div className="flex flex-col gap-1.5 border-b border-border/60 pb-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {category.name}
            </h2>
            {category.description && (
              <p className="text-sm leading-relaxed text-muted max-w-2xl">
                {category.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {category.skills.map((skill) => (
              <Card
                key={skill.name}
                hover
                className="flex flex-col justify-between p-5 gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm sm:text-base font-semibold text-foreground">
                      {skill.name}
                    </span>
                  </div>

                  {skill.isFeatured && (
                    <Badge variant="primary" className="text-[10px] px-2 py-0.5">
                      {t?.featuredBadge || (isFa ? "ویژه" : "Featured")}
                    </Badge>
                  )}
                </div>

                {skill.technology?.name &&
                  skill.technology.name.toLowerCase() !==
                    skill.name.toLowerCase() && (
                    <span className="text-xs text-muted -mt-1">
                      {skill.technology.name}
                    </span>
                  )}

                {skill.proficiency !== null && (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>{t?.proficiencyLabel || (isFa ? "میزان تسلط" : "Proficiency")}</span>
                      <span className="font-mono font-medium text-foreground">
                        {skill.proficiency}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                      <div
                        className="h-full rounded-full bg-primary/80 transition-all duration-300"
                        style={{ width: `${skill.proficiency}%` }}
                        role="progressbar"
                        aria-valuenow={skill.proficiency}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${skill.name} - ${skill.proficiency}%`}
                      />
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default SkillsCatalog;
