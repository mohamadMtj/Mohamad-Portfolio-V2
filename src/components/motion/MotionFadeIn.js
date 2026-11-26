"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Lightweight client leaf animation component using Motion 14.
 * Provides subtle fade-in and upward slide with full WCAG reduced motion respect.
 *
 * @param {Object} props
 * @param {import("react").ReactNode} props.children
 * @param {string} [props.className=""]
 * @param {number} [props.delay=0] - Delay in seconds
 * @param {number} [props.duration=0.45] - Duration in seconds
 * @param {number} [props.y=12] - Upward translation offset in px
 * @param {boolean} [props.viewport=true] - Trigger when scrolling into viewport
 */
export function MotionFadeIn({
  children,
  className = "",
  delay = 0,
  duration = 0.45,
  y = 12,
  viewport = true,
  ...rest
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return (
      <div className={className} {...rest}>
        {children}
      </div>
    );
  }

  const motionProps = viewport
    ? {
        initial: { opacity: 0, y },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: "-20px" },
      }
    : {
        initial: { opacity: 0, y },
        animate: { opacity: 1, y: 0 },
      };

  return (
    <motion.div
      className={className}
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1], // Smooth exponential deceleration
      }}
      {...motionProps}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export default MotionFadeIn;
