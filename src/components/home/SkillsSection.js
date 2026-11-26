"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { SkillShowcaseCard } from "@/components/skills/SkillShowcaseCard";
import { cn } from "@/lib/utils";

/**
 * Maps a valid CMS numeric proficiency value (0-100) into a clean
 * restrained textual label without displaying artificial percentages.
 *
 * @param {number|null|undefined} proficiency
 * @param {boolean} isEn
 * @returns {string|null}
 */
function resolveProficiencyLabel(proficiency, isEn) {
  if (typeof proficiency !== "number" || !Number.isFinite(proficiency)) {
    return null;
  }
  if (proficiency >= 90) return isEn ? "Expert" : "تخصصی";
  if (proficiency >= 75) return isEn ? "Advanced" : "پیشرفته";
  if (proficiency >= 50) return isEn ? "Intermediate" : "متوسط";
  return isEn ? "Familiar" : "آشنا";
}

/**
 * Separate Skills section for the homepage following the Technical Showcase / Minimal direction.
 * Preserves CMS categories, interactive filtering, skill names, and non-numeric proficiency tiers,
 * without duplicating the dedicated Technologies grid above it.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {Array<Object>} [props.categories=[]] - Normalized CMS skill categories with skills
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 */
export function SkillsSection({ dict, categories = [], locale = "fa" }) {
  const sectionDict = dict?.home?.skills;
  const isEn = locale === "en";
  const skillsHref = isEn ? "/en/skills" : "/skills";
  const [activeCategory, setActiveCategory] = useState("all");

  const validCategories = useMemo(
    () => (Array.isArray(categories) ? categories.filter((c) => c?.skills?.length > 0) : []),
    [categories]
  );

  const visibleSkills = useMemo(() => {
    const source =
      activeCategory === "all"
        ? validCategories
        : validCategories.filter((cat) => (cat.slug || cat.name) === activeCategory);

    const seen = new Set();
    const list = [];
    for (const cat of source) {
      for (const skill of cat.skills || []) {
        const key = (skill?.name || "").toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        list.push({
          ...skill,
          proficiencyLabel:
            skill.proficiencyLabel || resolveProficiencyLabel(skill.proficiency, isEn),
        });
      }
    }
    return list;
  }, [validCategories, activeCategory, isEn]);

  return (
    <section id="skills" className="border-t border-border/60 py-14 sm:py-20 relative">
      <Container className="flex flex-col gap-8 sm:gap-10">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <SectionHeading
            eyebrow={sectionDict?.eyebrow || (isEn ? "SKILLS" : "مهارت‌ها")}
            title={sectionDict?.title || (isEn ? "Skills & Expertise" : "مهارت‌های تخصصی")}
            description={sectionDict?.description}
            align="start"
          />
          <Link href={skillsHref} className="shrink-0">
            <Button variant="outline" size="sm">
              <span>{isEn ? "View Complete Catalog" : "مشاهده کاتالوگ کامل مهارت‌ها"}</span>
              <span className="font-mono text-primary rtl:rotate-180">&rarr;</span>
            </Button>
          </Link>
        </div>

        {/* Category Filter Pills */}
        {validCategories.length > 1 && (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={isEn ? "Filter skills by category" : "فیلتر مهارت‌ها بر اساس دسته‌بندی"}
          >
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              aria-pressed={activeCategory === "all"}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                activeCategory === "all"
                  ? "border-accent/60 bg-accent/15 text-foreground font-semibold"
                  : "border-border bg-surface text-text-secondary hover:text-foreground hover:border-border-strong"
              )}
            >
              {isEn ? "All" : "همه"}
            </button>
            {validCategories.map((cat) => {
              const catKey = cat.slug || cat.name;
              const isSelected = activeCategory === catKey;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => setActiveCategory(catKey)}
                  aria-pressed={isSelected}
                  className={cn(
                    "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                    isSelected
                      ? "border-accent/60 bg-accent/15 text-foreground font-semibold"
                      : "border-border bg-surface text-text-secondary hover:text-foreground hover:border-border-strong"
                  )}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Technical Showcase / Minimal Grid */}
        {visibleSkills.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visibleSkills.map((skill, idx) => (
              <SkillShowcaseCard key={skill.name || idx} skill={skill} index={idx} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-sm text-text-muted">
              {isEn
                ? "Skills catalog is currently being updated."
                : "کاتالوگ مهارت‌ها در حال به‌روزرسانی است."}
            </p>
          </div>
        )}
      </Container>
    </section>
  );
}

export default SkillsSection;
