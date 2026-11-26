"use client";

import { motion, useReducedMotion } from "motion/react";
import { TechBrandIcon } from "@/components/skills/TechBrandIcon";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

/**
 * Curated exhibition-style skill card.
 * Contains ONLY the prominent technology logo, clear skill name,
 * and optional textual proficiency label (if non-numeric text exists in CMS).
 * Non-interactive (<article>) so it never misleads users as clickable.
 *
 * @param {Object} props
 * @param {Object} props.skill - Normalized skill DTO
 * @param {number} [props.index=0] - Index for subtle entrance stagger
 */
export function SkillShowcaseCard({ skill, index = 0 }) {
  const shouldReduceMotion = useReducedMotion();

  const textProficiency =
    typeof skill?.proficiencyLabel === "string" && skill.proficiencyLabel.trim()
      ? skill.proficiencyLabel.trim()
      : null;

  const cardClasses = cn(
    "group relative flex h-full min-h-[156px] sm:min-h-[172px] flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border border-border/80 bg-surface-glass/85 p-5 sm:p-6 text-center backdrop-blur-md transition-all duration-200",
    "hover:-translate-y-1 hover:border-accent/60 hover:bg-surface-elevated hover:shadow-[var(--glow-accent)]",
    "focus-within:border-border-focus focus-within:ring-2 focus-within:ring-border-focus",
    "motion-reduce:hover:translate-y-0"
  );

  const innerContent = (
    <>
      {/* Subtle Top Corner Ambient Highlight */}
      <div
        className="pointer-events-none absolute -top-10 left-1/2 h-20 w-20 -translate-x-1/2 rounded-full bg-accent/10 opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />

      {/* Prominent Technology Logo Container */}
      <div className="relative z-10 flex h-16 w-16 sm:h-18 sm:w-18 items-center justify-center rounded-2xl border border-border/80 bg-surface-elevated/85 text-primary shadow-sm transition-all duration-200 group-hover:scale-110 group-hover:border-accent/45 group-hover:text-foreground motion-reduce:group-hover:scale-100">
        <TechBrandIcon
          name={skill.name}
          slug={skill.technology?.slug}
          className="h-9 w-9 sm:h-10 sm:w-10"
        />
      </div>

      {/* Clear Skill Name & Optional Non-Numeric Proficiency Badge */}
      <div className="relative z-10 flex flex-col items-center gap-1.5">
        <h3 className="text-sm sm:text-base font-bold tracking-tight text-foreground">
          {skill.name}
        </h3>

        {textProficiency && (
          <Badge variant="accent" className="text-[10px] px-2 py-0.5">
            {textProficiency}
          </Badge>
        )}
      </div>
    </>
  );

  if (shouldReduceMotion) {
    return <article className={cardClasses}>{innerContent}</article>;
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.04, 0.32),
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cardClasses}
    >
      {innerContent}
    </motion.article>
  );
}

export default SkillShowcaseCard;
