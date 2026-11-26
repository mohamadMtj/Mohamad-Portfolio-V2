/**
 * Minimal Split Education Cards (Server Component).
 * Reuses the split-card visual language in a slightly more compact proportion
 * for academic degrees and university records.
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

  const sortedEducations = Array.isArray(educations)
    ? [...educations].sort((a, b) => {
        const aStart = a?.startDate ? Date.parse(a.startDate) : 0;
        const bStart = b?.startDate ? Date.parse(b.startDate) : 0;
        return bStart - aStart;
      })
    : [];

  if (sortedEducations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-surface p-10 text-center sm:p-12">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface-elevated text-text-secondary">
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
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-text-secondary sm:text-base">
          {dict?.educationEmptyDescription ||
            (isFa
              ? "اطلاعات سوابق تحصیلی به زودی پس از به‌روزرسانی در پایگاه‌داده منتشر خواهد شد."
              : "Academic background and educational milestones will be published shortly.")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {sortedEducations.map((edu, index) => {
        const itemKey = `${edu.institution}-${edu.degree}-${edu.startDate || index}`;
        return (
          <article
            key={itemKey}
            className="overflow-hidden rounded-2xl sm:rounded-3xl border border-border/85 bg-surface shadow-sm"
          >
            <div className="grid grid-cols-1 md:grid-cols-[45fr_55fr]">
              {/* Left Panel (45%): Compact Gradient Academic Identity */}
              <div className="flex flex-col justify-between gap-3 bg-gradient-to-br from-primary/10 via-surface to-accent/14 p-5 sm:p-6 border-b md:border-b-0 md:border-e border-border/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {edu.datePeriod && (
                    <time
                      dateTime={edu.startDate || undefined}
                      className="text-xs font-semibold tracking-wide text-text-secondary ltr:font-mono rtl:font-fa rtl:tracking-normal"
                    >
                      {edu.datePeriod}
                    </time>
                  )}

                  {edu.isCurrent && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                      <span>{dict?.currentStudentBadge || (isFa ? "در حال تحصیل" : "Enrolled")}</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <h3 className="text-base font-bold tracking-tight text-foreground sm:text-lg leading-snug">
                    {edu.degree} — {edu.fieldOfStudy}
                  </h3>
                  <p className="text-sm font-medium text-text-secondary">
                    {edu.institution}
                  </p>
                </div>
              </div>

              {/* Right Panel (55%): Compact Accent-Outlined Academic Details */}
              <div className="flex flex-col justify-center gap-3 bg-surface-elevated/45 p-5 sm:p-6 border border-accent/25 md:border-s-0">
                {edu.description ? (
                  <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-line">
                    {edu.description}
                  </p>
                ) : (
                  <p className="text-sm text-text-secondary">
                    {edu.degree} — {edu.fieldOfStudy} ({edu.institution})
                  </p>
                )}

                {edu.grade && (
                  <div className="pt-1">
                    <span className="inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground">
                      {dict?.gradeLabel ? `${dict.gradeLabel}: ${edu.grade}` : edu.grade}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default EducationTimeline;
