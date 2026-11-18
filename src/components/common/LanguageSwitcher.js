"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLocaleOverride } from "@/context/LocaleOverrideContext";

/**
 * Presentational language switcher component (Client Component).
 * Subscribes to LocaleOverrideContext for dynamic page-specific alternate URLs
 * while preserving static layout fallback.
 *
 * @param {Object} props
 * @param {"fa"|"en"} [props.currentLocale="fa"] - Current active locale
 * @param {string} [props.alternateHref="/"] - Fallback destination URL
 * @param {string} [props.className=""] - Additional CSS classes
 */
export function LanguageSwitcher({
  currentLocale = "fa",
  alternateHref = "/",
  className = "",
}) {
  const { alternateHref: contextHref } = useLocaleOverride();
  const effectiveHref = contextHref !== undefined && contextHref !== null ? contextHref : alternateHref;

  const isFa = currentLocale === "fa";
  const destinationLabel = isFa ? "English" : "فارسی";
  const destinationBadge = isFa ? "EN" : "فا";

  const sharedClasses = cn(
    "inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors",
    "hover:border-border-strong hover:bg-surface-hover",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
    className
  );

  // If the target language is disabled, render as disabled
  if (!effectiveHref) {
    return (
      <span
        aria-disabled="true"
        className={cn(sharedClasses, "pointer-events-none opacity-40 select-none")}
      >
        <span className="text-muted">{destinationBadge}</span>
        <span>{destinationLabel}</span>
      </span>
    );
  }

  return (
    <Link
      href={effectiveHref}
      aria-label={`Switch language to ${destinationLabel}`}
      className={sharedClasses}
    >
      <span className="text-muted">{destinationBadge}</span>
      <span>{destinationLabel}</span>
    </Link>
  );
}

export default LanguageSwitcher;
