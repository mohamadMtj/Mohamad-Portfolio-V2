"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Mobile navigation menu with accessible toggle button and pure CSS transitions.
 *
 * @param {Object} props
 * @param {Array<{href: string, label: string}>} [props.links=[]]
 * @param {"fa"|"en"} [props.locale="fa"]
 * @param {string} [props.className=""]
 */
export function MobileMenu({ links = [], locale = "fa", className = "" }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const isFa = locale === "fa";
  const buttonLabel = isOpen
    ? isFa
      ? "بستن منوی ناوبری"
      : "Close navigation menu"
    : isFa
      ? "باز کردن منوی ناوبری"
      : "Open navigation menu";

  return (
    <div className={cn("relative md:hidden", className)}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="mobile-navigation-menu"
        aria-label={buttonLabel}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center justify-center rounded-lg border border-border p-2 text-muted transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {isOpen ? (
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        )}
      </button>

      <div
        id="mobile-navigation-menu"
        aria-hidden={!isOpen}
        className={cn(
          "fixed inset-x-0 top-16 border-b border-border bg-surface/95 backdrop-blur-md px-6 py-6 shadow-xl",
          "transition-all duration-200 ease-in-out motion-reduce:transition-none",
          isOpen
            ? "visible pointer-events-auto opacity-100 translate-y-0"
            : "invisible pointer-events-none opacity-0 -translate-y-2"
        )}
      >
        <nav aria-label="Mobile Navigation">
          <ul className="flex flex-col gap-2">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  tabIndex={isOpen ? 0 : -1}
                  className="block rounded-lg px-3 py-2 text-base font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export default MobileMenu;
