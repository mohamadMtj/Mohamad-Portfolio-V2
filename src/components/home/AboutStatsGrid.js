"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  STATS_COUNT_DURATION_MS,
  computeAnimatedStatValue,
} from "./aboutStatsUtils";

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function formatEditorialIndex(index, isFa) {
  const padded = String(index + 1).padStart(2, "0");
  if (!isFa) return padded;
  return padded.replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)] || digit);
}

/**
 * Prominent editorial figure rendered without card borders or dashboard boxes.
 * Uses lining tabular numerals (`font-en` / `font-fa`) and a single restrained
 * theme-aware accent tick so numbers command visual authority in both themes.
 *
 * @param {Object} props
 * @param {{value: number, label: string, kind?: string}} props.stat
 * @param {number} props.index
 * @param {boolean} props.isFa
 * @param {boolean} props.shouldAnimate
 */
function EditorialMetricFigure({ stat, index, isFa, shouldAnimate }) {
  const targetValue = Number.isFinite(Number(stat?.value)) ? Number(stat.value) : 0;
  const shouldReduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(targetValue);
  const rafRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  const runOneShotCountUp = useCallback(() => {
    if (hasAnimatedRef.current || shouldReduceMotion || targetValue <= 0) {
      setDisplayValue(targetValue);
      return;
    }
    hasAnimatedRef.current = true;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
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

  useEffect(() => {
    setDisplayValue(targetValue);
  }, [targetValue]);

  useEffect(() => {
    if (shouldAnimate) {
      runOneShotCountUp();
    }
  }, [shouldAnimate, runOneShotCountUp]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <div className="group flex flex-col items-start gap-2.5">
      {/* Subtle architectural accent bar + editorial index */}
      <div className="flex items-center gap-2.5">
        <span
          className="h-[2px] w-5 bg-accent transition-all duration-300 group-hover:w-8"
          aria-hidden="true"
        />
        <span
          className={cn(
            "text-[11px] font-semibold text-muted select-none",
            isFa ? "font-fa" : "font-mono"
          )}
          aria-hidden="true"
        >
          {formatEditorialIndex(index, isFa)}
        </span>
      </div>

      {/* Prominent Lining Numeral + High-Contrast `+` */}
      <dd
        dir="ltr"
        className={cn(
          "inline-flex items-baseline gap-1 tabular-nums text-[2.5rem] sm:text-[3.1rem] lg:text-[3.5rem] font-bold tracking-tight text-foreground leading-none",
          isFa ? "font-fa" : "font-en"
        )}
      >
        <span>{displayValue}</span>
        <span className="text-2xl sm:text-[1.75rem] font-semibold text-primary leading-none">
          +
        </span>
      </dd>

      {/* Clear Metric Label */}
      <dt className="text-xs sm:text-[13px] font-medium leading-snug text-text-secondary">
        {stat.label}
      </dt>
    </div>
  );
}

/**
 * Editorial statistics composition integrated directly into `#about` without
 * card containers, button chrome, or excessive internal borders.
 *
 * @param {Object} props
 * @param {Array<{value: number, label: string, kind?: string}>} [props.stats=[]]
 * @param {boolean} [props.isFa=false]
 * @param {string} [props.className=""]
 */
export function AboutStatsGrid({ stats = [], isFa = false, className = "" }) {
  const items = Array.isArray(stats) ? stats.slice(0, 4) : [];
  const containerRef = useRef(null);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (items.length === 0) return null;

  return (
    <dl
      ref={containerRef}
      aria-label={isFa ? "شاخص‌های آماری پورتفولیو" : "Portfolio summary metrics"}
      className={cn(
        "grid w-full gap-x-8 gap-y-7 pt-2",
        items.length === 1
          ? "grid-cols-1 max-w-xs"
          : items.length === 2
            ? "grid-cols-2 max-w-md"
            : items.length === 3
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2 sm:grid-cols-4",
        className
      )}
    >
      {items.map((stat, index) => (
        <EditorialMetricFigure
          key={stat.label}
          stat={stat}
          index={index}
          isFa={isFa}
          shouldAnimate={hasEntered}
        />
      ))}
    </dl>
  );
}

export default AboutStatsGrid;
