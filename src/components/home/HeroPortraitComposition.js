"use client";

import Image from "next/image";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Editorial rectangular portrait frame for the Hero section.
 * Uses the real portrait at /images/profile.webp with preserved aspect ratio,
 * subtle theme-accent ambient illumination, delicate architectural framing,
 * gentle floating motion, and accessible desktop pointer parallax.
 *
 * @param {Object} props
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 * @param {"desktop"|"mobile"} [props.variant="desktop"] - Presentation variant
 * @param {string} [props.className=""] - Optional wrapper styling
 */
export function HeroPortraitComposition({
  locale = "fa",
  variant = "desktop",
  className = "",
}) {
  const isEn = locale === "en";
  const isMobile = variant === "mobile";
  const shouldReduceMotion = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const springX = useSpring(pointerX, { stiffness: 120, damping: 20, mass: 0.5 });
  const springY = useSpring(pointerY, { stiffness: 120, damping: 20, mass: 0.5 });

  // Subtle parallax shifts bounded to avoid layout shift or visual discomfort
  const frameParallaxX = useTransform(springX, [-1, 1], [-5, 5]);
  const frameParallaxY = useTransform(springY, [-1, 1], [-5, 5]);
  const accentParallaxX = useTransform(springX, [-1, 1], [6, -6]);
  const accentParallaxY = useTransform(springY, [-1, 1], [6, -6]);

  const altText = isEn
    ? "Mohamad Mataji - Full-Stack Developer & AI Engineering Enthusiast"
    : "محمد متاجی - توسعه‌دهنده فول‌استک و علاقه‌مند به مهندسی هوش مصنوعی";

  const handleMouseMove = (event) => {
    if (isMobile || shouldReduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const normX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const normY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerX.set(Math.max(-1, Math.min(1, normX)));
    pointerY.set(Math.max(-1, Math.min(1, normY)));
  };

  const handleMouseLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.65, delay: isMobile ? 0.05 : 0.14, ease: [0.16, 1, 0.3, 1] }
      }
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "relative mx-auto select-none",
        isMobile
          ? "w-[224px] sm:w-[252px]"
          : "w-[296px] lg:w-[324px] xl:w-[356px]",
        className
      )}
    >
      {/* Subtle environmental lighting driven by active theme accent */}
      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion || isMobile
            ? undefined
            : { opacity: [0.5, 0.78, 0.5], scale: [0.97, 1.03, 0.97] }
        }
        transition={
          shouldReduceMotion || isMobile
            ? undefined
            : { duration: 7.5, repeat: Infinity, ease: "easeInOut" }
        }
        className={cn(
          "pointer-events-none absolute -inset-5 -z-20 rounded-[28px] blur-2xl",
          "bg-[radial-gradient(circle_at_60%_28%,var(--color-accent-muted),transparent_68%)]"
        )}
      />

      {/* Restrained offset editorial hairline frame */}
      <motion.div
        aria-hidden="true"
        style={
          shouldReduceMotion || isMobile
            ? undefined
            : { x: accentParallaxX, y: accentParallaxY }
        }
        className={cn(
          "pointer-events-none absolute inset-0 -z-10 rounded-[22px] border border-accent/30 transition-colors duration-300",
          isEn ? "translate-x-2.5 translate-y-2.5" : "-translate-x-2.5 translate-y-2.5"
        )}
      />

      {/* Subtle gentle float container (respects reduced motion) */}
      <motion.div
        animate={shouldReduceMotion || isMobile ? undefined : { y: [0, -5, 0] }}
        transition={
          shouldReduceMotion || isMobile
            ? undefined
            : { duration: 6.5, repeat: Infinity, ease: "easeInOut" }
        }
        style={
          shouldReduceMotion || isMobile
            ? undefined
            : { x: frameParallaxX, y: frameParallaxY }
        }
      >
        {/* Main Editorial Rectangular Portrait Frame */}
        <div
          className={cn(
            "group relative overflow-hidden rounded-[20px] border border-border-strong/80 bg-[#0A0D13] shadow-[var(--shadow-lg)] transition-[border-color,box-shadow] duration-300",
            "hover:border-accent/55",
            isMobile ? "aspect-[4/4.3]" : "aspect-[4/4.5]"
          )}
        >
          {/* Minimal architectural corner hairlines */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 start-3 z-20 h-3.5 w-3.5 border-t border-s border-accent/65 transition-opacity duration-300 group-hover:opacity-100 opacity-75"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 end-3 z-20 h-3.5 w-3.5 border-b border-e border-accent/65 transition-opacity duration-300 group-hover:opacity-100 opacity-75"
          />

          <Image
            src="/images/profile.webp"
            alt={altText}
            width={1003}
            height={1005}
            priority
            sizes={
              isMobile
                ? "(max-width: 640px) 224px, 252px"
                : "(max-width: 1280px) 324px, 356px"
            }
            className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />

          {/* Soft bottom gradient for clean editorial integration */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
          />

          {/* Subtle top specular rim highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-white/10"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

export default HeroPortraitComposition;
