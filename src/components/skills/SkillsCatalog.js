"use client";

import { useState, useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Card } from "@/components/ui/Card";
import { SkillShowcaseCard } from "@/components/skills/SkillShowcaseCard";
import { cn } from "@/lib/utils";

/**
 * Interactive Technical Skills Showcase (Client Component).
 * Reuses published CMS categories and skills, offering accessible category filtering,
 * subtle motion transitions, and a curated 4/3/2/2 responsive exhibition grid.
 *
 * @param {Object} props
 * @param {Object} props.catalog - Normalized public catalog DTO from skills.service.js
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Active locale
 */
export function SkillsCatalog({ catalog, dict, locale = "fa" }) {
  const t = dict?.skillsPage;
  const isFa = locale === "fa";
  const shouldReduceMotion = useReducedMotion();

  const categories = useMemo(
    () => (catalog?.categories || []).filter((cat) => Array.isArray(cat.skills) && cat.skills.length > 0),
    [catalog]
  );

  const [activeCategory, setActiveCategory] = useState("all");

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === activeCategory) || null,
    [categories, activeCategory]
  );

  const visibleSkills = useMemo(() => {
    if (activeCategory === "all" || !activeCategoryObj) {
      return categories.flatMap((cat) =>
        cat.skills.map((skill) => ({
          ...skill,
          _categorySlug: cat.slug,
        }))
      );
    }
    return activeCategoryObj.skills.map((skill) => ({
      ...skill,
      _categorySlug: activeCategoryObj.slug,
    }));
  }, [activeCategory, activeCategoryObj, categories]);

  if (categories.length === 0) {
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
              d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 002.25-2.25V5.25a2.25 2.25 0 00-2.25-2.25H6.75A2.25 2.25 0 004.5 5.25v13.5A2.25 2.25 0 006.75 21z"
            />
          </svg>
        </div>

        <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {t?.emptyTitle}
        </h2>
        <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-text-secondary sm:text-base">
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

  const allLabel = t?.allFilter || (isFa ? "همه مهارت‌ها" : "All Skills");

  const gridContent = (
    <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
      {visibleSkills.map((skill, idx) => (
        <SkillShowcaseCard
          key={`${skill._categorySlug}-${skill.name}`}
          skill={skill}
          index={idx}
        />
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      {/* Category Filter Bar (Horizontally scrollable on mobile, wraps cleanly on desktop) */}
      <div
        role="tablist"
        aria-label={isFa ? "فیلتر دسته‌بندی مهارت‌ها" : "Filter skills by category"}
        className="flex items-center gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === "all"}
          onClick={() => setActiveCategory("all")}
          className={cn(
            "shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs sm:text-sm font-medium transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
            activeCategory === "all"
              ? "border-accent bg-accent text-accent-foreground font-semibold shadow-sm glow-subtle-cyan"
              : "border-border bg-surface-glass/80 text-text-secondary hover:border-border-strong hover:bg-surface-elevated hover:text-foreground"
          )}
        >
          {allLabel}
        </button>

        {categories.map((category) => {
          const isSelected = activeCategory === category.slug;
          return (
            <button
              key={category.slug}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCategory(category.slug)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs sm:text-sm font-medium transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                isSelected
                  ? "border-accent bg-accent text-accent-foreground font-semibold shadow-sm glow-subtle-cyan"
                  : "border-border bg-surface-glass/80 text-text-secondary hover:border-border-strong hover:bg-surface-elevated hover:text-foreground"
              )}
            >
              {category.name}
            </button>
          );
        })}
      </div>

      {/* Optional Category Description when a specific category is selected */}
      {activeCategoryObj?.description && (
        <p className="max-w-2xl text-sm leading-relaxed text-text-secondary">
          {activeCategoryObj.description}
        </p>
      )}

      {/* Curated 4 / 3 / 2 / 2 Responsive Showcase Grid */}
      <div role="tabpanel" aria-label={activeCategoryObj?.name || allLabel}>
        {shouldReduceMotion ? (
          gridContent
        ) : (
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            {gridContent}
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default SkillsCatalog;
