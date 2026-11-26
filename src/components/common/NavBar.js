"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Minimal centered desktop navigation bar with clean typography,
 * subtle hover lift + accent tint, one-time initial entrance,
 * and a shared-layout animated active underline.
 *
 * @param {Object} props
 * @param {Array<{href: string, label: string, key?: string}>} [props.links=[]]
 * @param {string} [props.className=""]
 */
export function NavBar({ links = [], className = "" }) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();

  if (!links.length) {
    return null;
  }

  return (
    <motion.nav
      aria-label="Main Navigation"
      initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }
      }
      className={cn("hidden md:flex items-center", className)}
    >
      <ul className="flex items-center justify-center gap-7 lg:gap-9">
        {links.map((link) => {
          const isHome = link.href === "/" || link.href === "/en";
          const isActive = isHome
            ? pathname === link.href
            : pathname === link.href || (pathname && pathname.startsWith(`${link.href}/`));

          return (
            <li key={link.href} className="relative">
              <Link
                href={link.href}
                className={cn(
                  "relative inline-flex items-center py-1.5 text-sm font-medium transition-[color,transform] duration-200 ease-out motion-safe:hover:-translate-y-[1.5px] hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:rounded-sm",
                  isActive ? "text-foreground font-semibold" : "text-muted"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <span>{link.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="desktop-nav-active-underline"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-accent"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 380, damping: 30 }
                    }
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </motion.nav>
  );
}

export default NavBar;
