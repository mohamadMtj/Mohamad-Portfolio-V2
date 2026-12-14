"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Custom Creative Editorial typographic brand composition featuring the `MTJ`
 * monogram, architectural coordinate geometry, and controlled Motion 14 stroke reveal.
 *
 * Responsive art direction:
 * - Mobile (`<640px`): Deliberate horizontal composition pairing the `MTJ` emblem
 *   with the anchored identity block along a shared architectural baseline.
 * - Desktop (`lg+`): Monumental vertical sculptural centerpiece beside the biography.
 *
 * @param {Object} props
 * @param {boolean} [props.isFa=false]
 * @param {string|null} [props.fullName=null]
 * @param {string|null} [props.roleTitle=null]
 * @param {string|null} [props.location=null]
 * @param {string} [props.className=""]
 */
export function AboutTypographicMotif({
  isFa = false,
  fullName = null,
  roleTitle = null,
  location = null,
  className = "",
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      className={cn(
        "group relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end lg:gap-6 py-1 sm:py-2",
        className
      )}
    >
      {/* Monumental MTJ Typographic Sculpture + Architectural Geometry */}
      <div
        dir="ltr"
        className="relative flex items-center justify-center sm:justify-start lg:justify-end py-2 sm:py-4 select-none"
      >
        <div className="relative flex h-36 w-56 sm:h-48 sm:w-72 lg:h-64 lg:w-[22rem] items-center justify-center">
          {/* Architectural Circle & Orbital Sweep SVG */}
          <svg
            viewBox="0 0 360 260"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            {/* Outer architectural reference circle */}
            <circle
              cx="180"
              cy="130"
              r="108"
              stroke="var(--border)"
              strokeWidth="1"
              strokeDasharray="3 6"
            />

            {/* Axial crosshairs */}
            <line
              x1="28"
              y1="130"
              x2="332"
              y2="130"
              stroke="var(--border)"
              strokeWidth="1"
              opacity="0.65"
            />
            <line
              x1="180"
              y1="14"
              x2="180"
              y2="246"
              stroke="var(--border)"
              strokeWidth="1"
              opacity="0.45"
            />

            {/* Controlled Accent Orbital Arc (Motion 14 pathLength reveal) */}
            {shouldReduceMotion ? (
              <path
                d="M 46 168 C 110 212, 258 148, 318 82"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.85"
              />
            ) : (
              <motion.path
                d="M 46 168 C 110 212, 258 148, 318 82"
                stroke="var(--accent)"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                whileInView={{ pathLength: 1, opacity: 0.85 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{
                  pathLength: { duration: 0.95, delay: 0.15, ease: [0.16, 1, 0.3, 1] },
                  opacity: { duration: 0.35, delay: 0.15 },
                }}
              />
            )}

            {/* Geometric registration node */}
            <circle cx="318" cy="82" r="3.5" fill="var(--accent)" />
          </svg>

          {/* Layered Monogram: Ghost Outline + Primary Solid Display */}
          <div className="relative flex items-baseline justify-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute translate-x-1.5 translate-y-1.5 font-display text-[4rem] sm:text-[5.5rem] lg:text-[6.75rem] font-bold leading-none tracking-[-0.04em] text-transparent [-webkit-text-stroke:1px_var(--border-strong)] opacity-75 transition-transform duration-300 group-hover:translate-x-2.5 group-hover:translate-y-2.5 motion-reduce:group-hover:translate-x-1.5 motion-reduce:group-hover:translate-y-1.5"
            >
              MTJ
            </span>
            <span className="relative font-display text-[4rem] sm:text-[5.5rem] lg:text-[6.75rem] font-bold leading-none tracking-[-0.04em] text-foreground">
              MTJ
            </span>
          </div>
        </div>
      </div>

      {/* Anchored Editorial Identity Caption (no card frame) */}
      {(fullName || roleTitle || location) && (
        <div className="flex flex-col gap-1.5 border-s-2 border-accent ps-4 text-start lg:min-w-[16rem]">
          <span
            className={cn(
              "text-[11px] font-semibold text-primary/80",
              isFa ? "font-fa" : "font-mono uppercase tracking-[0.2em]"
            )}
          >
            {isFa ? "شناسه شخصی" : "MONOGRAM // ID"}
          </span>

          {fullName && (
            <p
              className={cn(
                "text-lg sm:text-xl font-bold tracking-tight text-foreground",
                isFa ? "font-fa tracking-normal" : "font-editorial"
              )}
            >
              {fullName}
            </p>
          )}

          {roleTitle && (
            <p className="text-xs sm:text-[13px] font-medium leading-relaxed text-text-secondary">
              {roleTitle}
            </p>
          )}

          {location && (
            <p
              className={cn(
                "mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary",
                !isFa && "font-mono"
              )}
            >
              <svg
                className="h-3.5 w-3.5 shrink-0 text-primary"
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
              <span>{location}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default AboutTypographicMotif;
