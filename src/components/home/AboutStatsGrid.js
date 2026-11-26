"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  STATS_COUNT_DURATION_MS,
  computeAnimatedStatValue,
} from "./aboutStatsUtils";

/**
 * Restrained semantic SVG icon for each statistics card category.
 *
 * @param {Object} props
 * @param {"projects"|"domains"|"skills"|"experiences"|"education"|string} props.kind
 * @param {string} [props.className="h-4 w-4"]
 */
function StatCardIcon({ kind, className = "h-4 w-4" }) {
  switch (kind) {
    case "projects":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6a2.25 2.25 0 002.227 1.932H19.05a2.25 2.25 0 002.227-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0V6A2.25 2.25 0 016 3.75h3.879a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H18A2.25 2.25 0 0120.25 9v.776" />
        </svg>
      );
    case "domains":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0l4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0l-5.571 3-5.571-3" />
        </svg>
      );
    case "skills":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
        </svg>
      );
    case "education":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.438 60.438 0 00-.491 6.347A48.62 48.62 0 0112 20.904a48.62 48.62 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.636 50.636 0 00-2.658-.813A59.906 59.906 0 0112 3.493a59.903 59.903 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
        </svg>
      );
    case "experiences":
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0" />
        </svg>
      );
  }
}

/**
 * Individual interactive statistics card with centered counter, `+` suffix,
 * tabular numerals, pointer/focus/tap count-up animation, and reduced-motion support.
 *
 * @param {Object} props
 * @param {{value: number, label: string, kind?: string}} props.stat
 * @param {boolean} props.isFa
 */
function AnimatedStatCard({ stat, isFa }) {
  const targetValue = Number.isFinite(Number(stat?.value)) ? Number(stat.value) : 0;
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(targetValue);
  const rafRef = useRef(null);
  const lastTriggerRef = useRef(0);

  // Sync displayValue if CMS target updates
  useEffect(() => {
    setDisplayValue(targetValue);
  }, [targetValue]);

  // Clean up pending frame on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const triggerCountUp = useCallback(() => {
    const now = performance.now();
    // Guard against rapid duplicate focus+click firing within the same interaction
    if (now - lastTriggerRef.current < 120) {
      return;
    }
    lastTriggerRef.current = now;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (shouldReduceMotion || targetValue <= 0) {
      setDisplayValue(targetValue);
      return;
    }

    const startTime = performance.now();
    setDisplayValue(0);

    const step = (frameTime) => {
      const elapsed = frameTime - startTime;
      const nextValue = computeAnimatedStatValue(
        targetValue,
        elapsed,
        STATS_COUNT_DURATION_MS
      );
      setDisplayValue(nextValue);

      if (elapsed < STATS_COUNT_DURATION_MS) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplayValue(targetValue);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [shouldReduceMotion, targetValue]);

  return (
    <button
      type="button"
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") {
          triggerCountUp();
        }
      }}
      onFocus={triggerCountUp}
      onClick={triggerCountUp}
      aria-label={`${targetValue}+ ${stat.label}`}
      className={cn(
        "group relative flex h-full min-h-[120px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] px-2.5 py-4 text-center",
        "border border-border/90 bg-surface/95 shadow-xs",
        "transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out",
        "hover:-translate-y-0.5 hover:border-accent/60 hover:bg-surface-elevated hover:shadow-md",
        "motion-reduce:hover:translate-y-0",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      )}
    >
      {/* Subtle Top Highlight Layer */}
      <span
        className="pointer-events-none flex h-8 w-8 items-center justify-center rounded-xl border border-border/80 bg-surface-elevated text-text-secondary transition-colors duration-200 group-hover:border-accent/45 group-hover:text-accent"
        aria-hidden="true"
      >
        <StatCardIcon kind={stat.kind} className="h-4 w-4" />
      </span>

      {/* Centered Dominant Number + `+` Suffix as a Single Tabular Unit */}
      <div
        dir="ltr"
        className={cn(
          "inline-flex items-baseline justify-center gap-0.5 tabular-nums text-2xl font-extrabold tracking-tight text-foreground sm:text-[26px] leading-none",
          isFa ? "font-fa" : "font-editorial"
        )}
      >
        <span>{displayValue}</span>
        <span className="text-lg font-bold text-accent sm:text-xl">+</span>
      </div>

      {/* Centered Descriptive Label */}
      <span className="w-full truncate text-center text-[11px] font-medium leading-snug text-text-secondary">
        {stat.label}
      </span>
    </button>
  );
}

/**
 * Responsive statistics grid rendered inside the About Me section.
 *
 * @param {Object} props
 * @param {Array<{value: number, label: string, kind?: string}>} [props.stats=[]]
 * @param {boolean} [props.isFa=false]
 */
export function AboutStatsGrid({ stats = [], isFa = false }) {
  const items = Array.isArray(stats) ? stats.slice(0, 4) : [];
  if (items.length === 0) return null;

  return (
    <div
      className={cn(
        "grid w-full gap-2.5 sm:gap-3 pt-1",
        items.length <= 2
          ? "grid-cols-2 max-w-sm"
          : items.length === 3
            ? "grid-cols-3"
            : "grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4"
      )}
    >
      {items.map((stat) => (
        <AnimatedStatCard key={stat.label} stat={stat} isFa={isFa} />
      ))}
    </div>
  );
}

export default AboutStatsGrid;
