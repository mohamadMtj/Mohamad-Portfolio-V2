import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Presentational language switcher component.
 *
 * @param {Object} props
 * @param {"fa"|"en"} [props.currentLocale="fa"] - Current active locale
 * @param {string} [props.alternateHref="/"] - Destination URL for the alternate locale
 * @param {string} [props.className=""] - Additional CSS classes
 */
export function LanguageSwitcher({
  currentLocale = "fa",
  alternateHref = "/",
  className = "",
}) {
  const isFa = currentLocale === "fa";
  const destinationLabel = isFa ? "English" : "فارسی";
  const destinationBadge = isFa ? "EN" : "فا";

  return (
    <Link
      href={alternateHref}
      aria-label={`Switch language to ${destinationLabel}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors",
        "hover:border-border-strong hover:bg-surface-hover",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
        className
      )}
    >
      <span className="text-muted">{destinationBadge}</span>
      <span>{destinationLabel}</span>
    </Link>
  );
}

export default LanguageSwitcher;
