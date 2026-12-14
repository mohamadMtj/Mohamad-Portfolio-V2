"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Scoped Swiss architectural hairline divider that draws cleanly from inline-start
 * on viewport entry while honoring `prefers-reduced-motion`.
 *
 * @param {Object} props
 * @param {string} [props.className=""]
 * @param {number} [props.delay=0.05]
 */
export function AboutHairlineReveal({ className = "", delay = 0.05 }) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <div
        className={cn("h-px w-full bg-border/80", className)}
        aria-hidden="true"
      />
    );
  }

  return (
    <motion.div
      aria-hidden="true"
      initial={{ scaleX: 0, opacity: 0.4 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.65,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn(
        "h-px w-full origin-left rtl:origin-right bg-border/80",
        className
      )}
    />
  );
}

export default AboutHairlineReveal;
