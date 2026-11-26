"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/common/ThemeToggle";

/**
 * Renders dedicated semantic navigation SVG icons.
 *
 * @param {Object} props
 * @param {"home"|"projects"|"skills"|"experience"|"contact"|string} props.itemKey
 * @param {string} [props.className=""]
 */
function MobileNavIcon({ itemKey, className = "h-5 w-5" }) {
  switch (itemKey) {
    case "home":
      return (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      );
    case "projects":
      return (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
      );
    case "skills":
      return (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
          />
        </svg>
      );
    case "experience":
      return (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      );
    case "contact":
      return (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Mobile floating bottom navigation pill bar inspired by Denj UI.
 * Features a fixed rounded pill layout, glassmorphism background,
 * localized route labels, SVG icons, and a smooth animated active route indicator.
 *
 * @param {Object} props
 * @param {Array<{href: string, label: string, key?: string}>} [props.links=[]]
 * @param {"fa"|"en"} [props.locale="fa"]
 * @param {string} [props.className=""]
 */
export function MobileBottomNav({ links = [], locale = "fa", className = "" }) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const isFa = locale === "fa";

  if (!links.length) {
    return null;
  }

  return (
    <nav
      aria-label={isFa ? "ناوبری همراه" : "Mobile Navigation"}
      className={cn(
        "fixed z-40 inset-x-0 mx-auto w-[calc(100%-16px)] max-w-[420px] md:hidden select-none",
        className
      )}
      style={{
        bottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      }}
    >
      <div className="flex items-center justify-center gap-2">
        <div
          className={cn(
            "relative flex-1 min-w-0 grid grid-cols-5 gap-0.5 sm:gap-1 p-1 sm:p-1.5 rounded-full border border-border-strong/90 bg-surface-glass-elevated backdrop-blur-2xl shadow-nav-pill",
            isFa ? "font-fa" : "font-en"
          )}
        >
        {links.map((link) => {
          const isHome = link.href === "/" || link.href === "/en";
          const isActive = isHome
            ? pathname === link.href
            : pathname === link.href || (pathname && pathname.startsWith(`${link.href}/`));

          const itemKey =
            link.key || (isHome ? "home" : link.href.split("/").filter(Boolean).pop());

          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center justify-center py-1 px-0.5 min-h-[46px] sm:min-h-[50px] rounded-full transition-colors duration-150 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                isActive
                  ? "text-primary"
                  : "text-text-secondary hover:text-foreground active:scale-95 transition-transform"
              )}
            >
              {/* Smooth Animated Active Pill Indicator */}
              {isActive && (
                <motion.span
                  layoutId="mobile-bottom-nav-active-pill"
                  className="absolute inset-0 rounded-full bg-surface-elevated border border-primary/35 shadow-xs glow-subtle-violet"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 32 }
                  }
                />
              )}

              {/* Icon & Label Content */}
              <span className="relative z-10 flex flex-col items-center justify-center gap-1">
                <MobileNavIcon
                  itemKey={itemKey}
                  className={cn(
                    "h-5 w-5 transition-transform duration-200",
                    isActive ? "scale-105 text-primary" : "text-text-secondary"
                  )}
                />
                <span
                  className={cn(
                    "text-[10px] leading-none font-medium tracking-tight truncate max-w-[56px] sm:max-w-[62px]",
                    isActive ? "text-foreground font-semibold" : "text-text-secondary"
                  )}
                >
                  {link.label}
                </span>
              </span>
            </Link>
          );
        })}
        </div>

        <ThemeToggle locale={locale} variant="mobile" />
      </div>
    </nav>
  );
}

export default MobileBottomNav;
