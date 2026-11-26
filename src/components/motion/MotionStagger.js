"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Container component that staggers entrance animations of direct MotionFadeIn children.
 *
 * @param {Object} props
 * @param {import("react").ReactNode} props.children
 * @param {string} [props.className=""]
 * @param {number} [props.staggerChildren=0.08]
 * @param {number} [props.delayChildren=0]
 */
export function MotionStagger({
  children,
  className = "",
  staggerChildren = 0.08,
  delayChildren = 0,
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

  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-20px" }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren,
            delayChildren,
          },
        },
      }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export default MotionStagger;
