import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

/**
 * Reusable Professional Experience Timeline (Server Component).
 * Renders a responsive career timeline with company logos, employment type badges,
 * date periods, and role descriptions, or a polished empty state.
 *
 * @param {Object} props
 * @param {Array<Object>} [props.experiences=[]] - Normalized Experience DTO array
 * @param {Object} props.dict - Dictionary namespace for experience (dict.experiencePage)
 * @param {"fa"|"en"} [props.locale="fa"] - Active locale
 */
export function ExperienceTimeline({
  experiences = [],
  dict,
  locale = "fa",
}) {
  const isFa = locale === "fa";

  if (!experiences || experiences.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center p-10 text-center sm:p-14">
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
              d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z"
            />
          </svg>
        </div>

        <h3 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {dict?.experienceEmptyTitle ||
            (isFa
              ? "سوابق شغلی در حال آماده‌سازی و انتشار"
              : "Work Experience in Preparation")}
        </h3>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
          {dict?.experienceEmptyDescription ||
            (isFa
              ? "اطلاعات سوابق شغلی و تجربیات کاری به زودی پس از به‌روزرسانی در پایگاه‌داده منتشر خواهد شد."
              : "Career history and professional milestones are being finalized and will be published shortly.")}
        </p>
      </Card>
    );
  }

  return (
    <ol className="relative flex flex-col gap-6 sm:gap-8 border-s border-border ps-6 sm:ps-8 ms-3 sm:ms-4">
      {experiences.map((exp, index) => {
        const itemKey = `${exp.company}-${exp.startDate || index}`;
        return (
          <li key={itemKey} className="relative flex flex-col gap-3">
            {/* Timeline icon / logo anchor */}
            <span
              className="absolute -start-[41px] sm:-start-[49px] top-1 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-border bg-surface-elevated text-foreground shadow-sm overflow-hidden"
              aria-hidden="true"
            >
              {exp.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={exp.logoUrl}
                  alt={exp.company}
                  className="h-5 w-5 sm:h-6 sm:w-6 object-contain"
                />
              ) : (
                <span className="text-xs sm:text-sm font-bold text-primary">
                  {exp.company ? exp.company.charAt(0).toUpperCase() : "•"}
                </span>
              )}
            </span>

            {/* Experience Card */}
            <Card hover className="flex flex-col gap-3.5 p-5 sm:p-6">
              {/* Header: Position & Company */}
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <div>
                  <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                    {exp.position}
                  </h3>
                  <div className="mt-0.5 text-sm font-medium text-foreground/80">
                    {exp.companyUrl ? (
                      <a
                        href={exp.companyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-primary hover:underline transition-colors"
                      >
                        {exp.company}
                        <svg
                          className="h-3.5 w-3.5 opacity-70"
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
                    ) : (
                      <span>{exp.company}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Meta Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {exp.datePeriod && (
                  <Badge variant="outline" className="text-xs font-normal">
                    <time dateTime={exp.startDate || undefined}>
                      {exp.datePeriod}
                    </time>
                  </Badge>
                )}

                {exp.isCurrent && (
                  <Badge variant="secondary" className="text-xs">
                    {dict?.currentBadge || (isFa ? "مشغول به کار" : "Active")}
                  </Badge>
                )}

                {exp.employmentTypeLabel && (
                  <Badge variant="primary" className="text-xs">
                    {exp.employmentTypeLabel}
                  </Badge>
                )}

                {exp.location && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted">
                    <svg
                      className="h-3.5 w-3.5 text-muted/70"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                      />
                    </svg>
                    {exp.location}
                  </span>
                )}
              </div>

              {/* Description */}
              {exp.description && (
                <p className="mt-1 text-sm leading-relaxed text-muted whitespace-pre-line">
                  {exp.description}
                </p>
              )}
            </Card>
          </li>
        );
      })}
    </ol>
  );
}
