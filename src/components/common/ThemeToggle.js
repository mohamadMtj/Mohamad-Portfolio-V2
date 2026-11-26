"use client";

import { cn } from "@/lib/utils";
import { useTheme } from "@/context/ThemeContext";

/**
 * Accessible Day/Night theme toggle button.
 * Uses CSS attribute selectors for immediate icon rendering without hydration mismatch.
 *
 * @param {Object} props
 * @param {"fa"|"en"} [props.locale="fa"]
 * @param {"desktop"|"mobile"} [props.variant="desktop"]
 * @param {string} [props.className=""]
 */
export function ThemeToggle({ locale = "fa", variant = "desktop", className = "" }) {
  const { theme, mounted, toggleTheme } = useTheme();
  const isFa = locale === "fa";
  const isLight = mounted ? theme === "light" : false;

  const ariaLabel = !mounted
    ? isFa
      ? "تغییر تم روز و شب"
      : "Toggle Day/Night theme"
    : isLight
      ? isFa
        ? "تغییر به تم شب"
        : "Switch to Nightfall theme"
      : isFa
        ? "تغییر به تم روز"
        : "Switch to Daylight theme";

  const isMobile = variant === "mobile";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={ariaLabel}
      title={ariaLabel}
      aria-pressed={mounted ? isLight : undefined}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-full border transition-all duration-200 select-none active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
        isMobile
          ? "h-[54px] w-[54px] shrink-0 border-border-strong/90 bg-surface-glass-elevated backdrop-blur-2xl shadow-nav-pill text-foreground hover:border-accent hover:text-accent"
          : "h-8 gap-1.5 px-2.5 border-border/80 bg-surface-glass/80 backdrop-blur-md text-xs font-medium text-foreground hover:border-border-strong hover:bg-surface-elevated",
        className
      )}
    >
      {/* Sun icon shown when Nightfall is active (click to switch to Daylight) */}
      <svg
        className={cn(
          "h-4 w-4 shrink-0 text-accent [html[data-theme='light']_&]:hidden",
          isMobile && "h-5 w-5"
        )}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>

      {/* Moon icon shown when Daylight is active (click to switch to Nightfall) */}
      <svg
        className={cn(
          "hidden h-4 w-4 shrink-0 text-primary [html[data-theme='light']_&]:block",
          isMobile && "h-5 w-5"
        )}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
        />
      </svg>

      {!isMobile && (
        <>
          <span className="[html[data-theme='light']_&]:hidden">
            {isFa ? "روز" : "Day"}
          </span>
          <span className="hidden [html[data-theme='light']_&]:inline">
            {isFa ? "شب" : "Night"}
          </span>
        </>
      )}
    </button>
  );
}

export default ThemeToggle;
