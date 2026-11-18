import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

/**
 * Reusable Education Timeline Component (Server Component).
 * Renders a responsive academic timeline with institution logos, degree details,
 * date periods, and academic honors, or a polished empty state.
 *
 * @param {Object} props
 * @param {Array<Object>} [props.educations=[]] - Normalized Education DTO array
 * @param {Object} props.dict - Dictionary namespace for experience (dict.experiencePage)
 * @param {"fa"|"en"} [props.locale="fa"] - Active locale
 */
export function EducationTimeline({
  educations = [],
  dict,
  locale = "fa",
}) {
  const isFa = locale === "fa";

  if (!educations || educations.length === 0) {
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
              d="M4.26 10.147a60.438 60.438 0 00-.491 6.347A48.62 48.62 0 0112 20.904a48.62 48.62 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.636 50.636 0 00-2.658-.813A59.906 59.906 0 0112 3.493a59.903 59.903 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5"
            />
          </svg>
        </div>

        <h3 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {dict?.educationEmptyTitle ||
            (isFa
              ? "سوابق تحصیلی در حال آماده‌سازی و انتشار"
              : "Education Records in Preparation")}
        </h3>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
          {dict?.educationEmptyDescription ||
            (isFa
              ? "اطلاعات سوابق تحصیلی به زودی پس از به‌روزرسانی در پایگاه‌داده منتشر خواهد شد."
              : "Academic background and educational milestones will be published shortly.")}
        </p>
      </Card>
    );
  }

  return (
    <ol className="relative flex flex-col gap-6 sm:gap-8 border-s border-border ps-6 sm:ps-8 ms-3 sm:ms-4">
      {educations.map((edu, index) => {
        const itemKey = `${edu.institution}-${edu.degree}-${edu.startDate || index}`;
        return (
          <li key={itemKey} className="relative flex flex-col gap-3">
            {/* Timeline icon / logo anchor */}
            <span
              className="absolute -start-[41px] sm:-start-[49px] top-1 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-border bg-surface-elevated text-foreground shadow-sm overflow-hidden"
              aria-hidden="true"
            >
              {edu.logoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={edu.logoUrl}
                  alt={edu.institution}
                  className="h-5 w-5 sm:h-6 sm:w-6 object-contain"
                />
              ) : (
                <span className="text-xs sm:text-sm font-bold text-primary">
                  {edu.institution ? edu.institution.charAt(0).toUpperCase() : "•"}
                </span>
              )}
            </span>

            {/* Education Card */}
            <Card hover className="flex flex-col gap-3.5 p-5 sm:p-6">
              {/* Header: Degree, Field & Institution */}
              <div>
                <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                  {edu.degree} — {edu.fieldOfStudy}
                </h3>
                <div className="mt-0.5 text-sm font-medium text-foreground/80">
                  {edu.institution}
                </div>
              </div>

              {/* Meta Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {edu.datePeriod && (
                  <Badge variant="outline" className="text-xs font-normal">
                    <time dateTime={edu.startDate || undefined}>
                      {edu.datePeriod}
                    </time>
                  </Badge>
                )}

                {edu.isCurrent && (
                  <Badge variant="secondary" className="text-xs">
                    {dict?.currentStudentBadge || (isFa ? "در حال تحصیل" : "Enrolled")}
                  </Badge>
                )}

                {edu.grade && (
                  <Badge variant="primary" className="text-xs">
                    {dict?.gradeLabel ? `${dict.gradeLabel}: ${edu.grade}` : edu.grade}
                  </Badge>
                )}
              </div>

              {/* Description */}
              {edu.description && (
                <p className="mt-1 text-sm leading-relaxed text-muted whitespace-pre-line">
                  {edu.description}
                </p>
              )}
            </Card>
          </li>
        );
      })}
    </ol>
  );
}
