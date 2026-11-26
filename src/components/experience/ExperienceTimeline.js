"use client";

import { useState, useMemo } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Sorts experience entries by actual date fields, newest first.
 * Current roles are prioritized when start dates are equal.
 *
 * @param {Array<Object>} items
 * @returns {Array<Object>}
 */
function sortByNewestDate(items) {
  return [...items].sort((a, b) => {
    const aStart = a?.startDate ? Date.parse(a.startDate) : 0;
    const bStart = b?.startDate ? Date.parse(b.startDate) : 0;
    if (bStart !== aStart) return bStart - aStart;
    if (Boolean(b?.isCurrent) !== Boolean(a?.isCurrent)) {
      return b?.isCurrent ? 1 : -1;
    }
    const aEnd = a?.endDate ? Date.parse(a.endDate) : 0;
    const bEnd = b?.endDate ? Date.parse(b.endDate) : 0;
    return bEnd - aEnd;
  });
}

/**
 * Minimal Split Experience Cards with interactive click-to-explore details.
 * Reproduces the signature two-panel horizontal split card (45% gradient identity /
 * 55% accent-outlined summary) with smooth Motion expand/collapse and full RTL/LTR support.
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
  const shouldReduceMotion = useReducedMotion();
  const [selectedKey, setSelectedKey] = useState(null);

  const sortedExperiences = useMemo(
    () => (Array.isArray(experiences) ? sortByNewestDate(experiences) : []),
    [experiences]
  );

  if (sortedExperiences.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-surface p-10 text-center sm:p-14">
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
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-text-secondary sm:text-base">
          {dict?.experienceEmptyDescription ||
            (isFa
              ? "اطلاعات سوابق شغلی و تجربیات کاری به زودی پس از به‌روزرسانی در پایگاه‌داده منتشر خواهد شد."
              : "Career history and professional milestones are being finalized and will be published shortly.")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-7">
      {sortedExperiences.map((exp, index) => {
        const itemKey = `${exp.company}-${exp.position}-${exp.startDate || index}`;
        const isSelected = selectedKey === itemKey;
        const detailsId = `experience-details-${index}`;

        const hasResponsibilities =
          Array.isArray(exp.responsibilities) && exp.responsibilities.length > 0;
        const hasAchievements =
          Array.isArray(exp.achievements) && exp.achievements.length > 0;
        const hasTechnologies =
          Array.isArray(exp.technologies) && exp.technologies.length > 0;

        return (
          <article key={itemKey} className="flex flex-col">
            <button
              type="button"
              aria-expanded={isSelected}
              aria-controls={detailsId}
              onClick={() => setSelectedKey(isSelected ? null : itemKey)}
              className={cn(
                "group w-full cursor-pointer text-start rounded-2xl sm:rounded-3xl overflow-hidden transition-all duration-200",
                "border bg-surface shadow-sm hover:shadow-md",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isSelected
                  ? "border-accent ring-1 ring-accent/35 shadow-md"
                  : "border-border/85 hover:border-accent/55"
              )}
            >
              <div className="grid grid-cols-1 md:grid-cols-[45fr_55fr]">
                {/* Left Panel (45%): Gradient Identity Panel */}
                <div
                  className={cn(
                    "relative flex flex-col justify-between gap-4 p-6 sm:p-7 lg:p-8",
                    "bg-gradient-to-br from-primary/12 via-surface to-accent/16",
                    "border-b md:border-b-0 md:border-e border-border/70"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {exp.datePeriod && (
                      <time
                        dateTime={exp.startDate || undefined}
                        className="text-xs font-semibold tracking-wide text-text-secondary ltr:font-mono rtl:font-fa rtl:tracking-normal"
                      >
                        {exp.datePeriod}
                      </time>
                    )}

                    {exp.isCurrent && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                        <span>{dict?.currentBadge || (isFa ? "مشغول به کار" : "Active")}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-lg font-bold tracking-tight text-foreground sm:text-xl lg:text-2xl leading-snug">
                      {exp.position}
                    </h3>
                    <p className="text-sm font-medium text-text-secondary sm:text-base">
                      {exp.company}
                    </p>
                  </div>

                  {exp.employmentTypeLabel && (
                    <div>
                      <span className="inline-flex items-center rounded-full border border-border-strong/80 bg-surface-elevated/70 px-3 py-1 text-xs font-medium text-foreground">
                        {exp.employmentTypeLabel}
                      </span>
                    </div>
                  )}
                </div>

                {/* Right Panel (55%): Accent-Outlined Summary Panel */}
                <div
                  className={cn(
                    "flex flex-col justify-between gap-4 p-6 sm:p-7 lg:p-8 transition-colors duration-200",
                    "bg-surface-elevated/45 border border-transparent",
                    isSelected
                      ? "md:border-accent/40 bg-surface-elevated/70"
                      : "group-hover:bg-surface-elevated/65"
                  )}
                >
                  <div className="flex flex-col gap-3">
                    {exp.description ? (
                      <p
                        className={cn(
                          "text-sm leading-relaxed text-text-secondary sm:text-[15px]",
                          !isSelected && "line-clamp-3"
                        )}
                      >
                        {exp.description}
                      </p>
                    ) : (
                      <p className="text-sm italic text-text-muted">
                        {isFa
                          ? "جزئیات تکمیلی این موقعیت شغلی ثبت نشده است."
                          : "No additional role summary provided."}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50">
                    {exp.location ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                        <svg
                          className="h-3.5 w-3.5 text-accent"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.8}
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
                        <span>{exp.location}</span>
                      </span>
                    ) : (
                      <span />
                    )}

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground group-hover:text-accent transition-colors">
                      <span>
                        {isSelected
                          ? isFa
                            ? "بستن جزئیات"
                            : "Hide details"
                          : isFa
                            ? "مشاهده جزئیات"
                            : "Explore details"}
                      </span>
                      <svg
                        className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          isSelected && "rotate-180"
                        )}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                        aria-hidden="true"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            </button>

            {/* Expandable Details Section Directly Beneath the Selected Card */}
            <AnimatePresence initial={false}>
              {isSelected && (
                <motion.div
                  id={detailsId}
                  initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="overflow-hidden"
                >
                  <div className="mt-2.5 rounded-2xl border border-accent/35 bg-surface-elevated/85 p-6 sm:p-7 shadow-xs">
                    <div className="flex flex-col gap-5">
                      {/* Full Description */}
                      {exp.description && (
                        <div className="flex flex-col gap-1.5">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
                            {isFa ? "شرح کامل نقش" : "Role Overview"}
                          </h4>
                          <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-line sm:text-[15px]">
                            {exp.description}
                          </p>
                        </div>
                      )}

                      {/* Optional CMS Responsibilities */}
                      {hasResponsibilities && (
                        <div className="flex flex-col gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
                            {isFa ? "مسئولیت‌ها" : "Responsibilities"}
                          </h4>
                          <ul className="list-disc ps-5 space-y-1.5 text-sm text-text-secondary">
                            {exp.responsibilities.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Optional CMS Achievements */}
                      {hasAchievements && (
                        <div className="flex flex-col gap-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-accent">
                            {isFa ? "دستاوردها" : "Achievements"}
                          </h4>
                          <ul className="list-disc ps-5 space-y-1.5 text-sm text-text-secondary">
                            {exp.achievements.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Optional CMS Technologies */}
                      {hasTechnologies && (
                        <div className="flex flex-wrap items-center gap-2">
                          {exp.technologies.map((tech, i) => (
                            <span
                              key={i}
                              className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground"
                            >
                              {typeof tech === "string" ? tech : tech?.name}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Metadata Footer inside Expanded Panel */}
                      {(exp.location || exp.companyUrl || exp.employmentTypeLabel || exp.datePeriod) && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4 text-xs text-text-secondary">
                          <div className="flex flex-wrap items-center gap-3">
                            {exp.datePeriod && (
                              <span className="ltr:font-mono rtl:font-fa">{exp.datePeriod}</span>
                            )}
                            {exp.employmentTypeLabel && (
                              <span>• {exp.employmentTypeLabel}</span>
                            )}
                            {exp.location && <span>• {exp.location}</span>}
                          </div>

                          {exp.companyUrl && (
                            <a
                              href={exp.companyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-semibold text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded"
                            >
                              <span>{exp.company}</span>
                              <svg
                                className="h-3.5 w-3.5"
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
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </article>
        );
      })}
    </div>
  );
}

export default ExperienceTimeline;
