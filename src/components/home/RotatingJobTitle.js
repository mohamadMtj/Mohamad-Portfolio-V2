"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export const JOB_TITLE_ROTATION_INTERVAL_MS = 3000;

/**
 * Automatic vertical rotating specialization badge for the Hero subtitle.
 * Incoming titles enter smoothly from above (-105% -> 0%), while outgoing titles
 * exit smoothly downward (0% -> +105%) inside a clipped grid slot with zero layout jump.
 * Respects prefers-reduced-motion and provides static screen-reader text.
 *
 * @param {Object} props
 * @param {string[]} [props.titles=[]] - Ordered list of rotating titles
 * @param {number} [props.intervalMs=3000] - Rotation interval in milliseconds
 * @param {string} [props.className=""] - Optional wrapper styling
 */
export function RotatingJobTitle({
  titles = [],
  intervalMs = JOB_TITLE_ROTATION_INTERVAL_MS,
  className = "",
}) {
  const shouldReduceMotion = useReducedMotion();

  const safeTitles = useMemo(
    () =>
      Array.isArray(titles)
        ? titles.map((t) => (typeof t === "string" ? t.trim() : "")).filter(Boolean)
        : [],
    [titles]
  );

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (shouldReduceMotion || safeTitles.length <= 1) {
      return undefined;
    }

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeTitles.length);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [shouldReduceMotion, safeTitles.length, intervalMs]);

  if (safeTitles.length === 0) {
    return null;
  }

  const safeIdx = activeIndex % safeTitles.length;
  const activeTitle = safeTitles[safeIdx];
  const srSummary = safeTitles.join(", ");

  if (shouldReduceMotion || safeTitles.length === 1) {
    return (
      <span className={cn("inline-block text-border-focus", className)}>
        {safeTitles[0]}
      </span>
    );
  }

  return (
    <>
      <span className="sr-only">{srSummary}</span>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-grid overflow-hidden align-bottom py-0.5",
          className
        )}
      >
        {/* Invisible grid sizers lock container width/height to prevent layout shifts */}
        {safeTitles.map((title) => (
          <span
            key={`sizer-${title}`}
            className="invisible col-start-1 row-start-1 whitespace-nowrap px-0.5 select-none pointer-events-none"
          >
            {title}
          </span>
        ))}

        {/* Synchronized vertical drum transition: enter from above, exit downward */}
        <AnimatePresence mode="sync" initial={false}>
          <motion.span
            key={`${safeIdx}-${activeTitle}`}
            initial={{ y: "-105%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "105%", opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="col-start-1 row-start-1 whitespace-nowrap px-0.5 text-border-focus"
          >
            {activeTitle}
          </motion.span>
        </AnimatePresence>
      </span>
    </>
  );
}

export default RotatingJobTitle;
