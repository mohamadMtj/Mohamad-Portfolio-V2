import { cn } from "@/lib/utils";
import { OFFICIAL_SOCIAL_LINKS } from "@/modules/profile/profile.service";

/**
 * Renders recognizable vector brand icons for supported social platforms.
 *
 * @param {Object} props
 * @param {"github"|"instagram"|"telegram"|string} props.platform
 * @param {string} [props.className="h-5 w-5"]
 */
function SocialPlatformIcon({ platform, className = "h-5 w-5" }) {
  switch (platform) {
    case "github":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
          />
        </svg>
      );
    case "instagram":
      return (
        <svg
          className={className}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.85}
          aria-hidden="true"
        >
          <rect width="18" height="18" x="3" y="3" rx="5" ry="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "telegram":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.665 3.717l-17.73 6.837c-1.21.486-1.203 1.161-.222 1.462l4.552 1.42 10.532-6.645c.498-.303.953-.14.579.192l-8.533 7.701h-.002l.002.001-.314 4.692c.46 0 .663-.211.921-.46l2.211-2.15 4.599 3.397c.848.467 1.457.227 1.668-.785l3.019-14.228c.309-1.239-.473-1.8-1.282-1.434z" />
        </svg>
      );
    default:
      return null;
  }
}

/**
 * Reusable accessible social links component (Server Component).
 * Renders clickable external anchors for GitHub, Instagram, and Telegram
 * styled consistently with the Futuristic Premium design system.
 *
 * @param {Object} props
 * @param {Array<{platform: string, labelEn: string, labelFa: string, handle: string, url: string}>} [props.links]
 * @param {"fa"|"en"} [props.locale="fa"]
 * @param {"hero"|"footer"|"contact"} [props.variant="hero"]
 * @param {string} [props.className=""]
 */
export function SocialLinks({
  links = OFFICIAL_SOCIAL_LINKS,
  locale = "fa",
  variant = "hero",
  className = "",
}) {
  const isFa = locale === "fa";
  const items = Array.isArray(links) && links.length > 0 ? links : OFFICIAL_SOCIAL_LINKS;

  if (variant === "contact") {
    return (
      <div className={cn("grid grid-cols-1 gap-2.5 sm:grid-cols-3", className)}>
        {items.map((item) => {
          const platformLabel = isFa ? item.labelFa : item.labelEn;
          const ariaLabel = isFa
            ? `${platformLabel} (${item.handle}) - باز شدن در تب جدید`
            : `${platformLabel} (${item.handle}) - opens in new tab`;

          return (
            <a
              key={item.platform}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={ariaLabel}
              className="group flex items-center gap-3 rounded-xl border border-border/80 bg-surface-elevated/60 px-3.5 py-2.5 text-foreground transition-all duration-200 hover:border-primary/50 hover:bg-surface-elevated hover:text-primary active:scale-[0.98] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary transition-colors group-hover:border-primary/40 group-hover:text-primary">
                <SocialPlatformIcon platform={item.platform} className="h-[18px] w-[18px]" />
              </span>
              <span className="flex min-w-0 flex-col text-start">
                <span className="text-xs font-semibold text-foreground group-hover:text-primary truncate">
                  {platformLabel}
                </span>
                <span dir="ltr" className="text-[11px] font-mono text-text-secondary truncate">
                  {item.handle}
                </span>
              </span>
            </a>
          );
        })}
      </div>
    );
  }

  const buttonClasses =
    variant === "footer"
      ? "inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/80 bg-surface-elevated/70 text-text-secondary transition-all duration-200 hover:border-accent/60 hover:bg-surface-elevated hover:text-foreground active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      : "inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border-strong/80 bg-surface-glass/75 text-text-secondary backdrop-blur-sm transition-all duration-200 hover:border-primary/50 hover:bg-surface-elevated hover:text-primary active:scale-95 motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus";

  return (
    <div
      className={cn("flex items-center gap-2.5", className)}
      role="group"
      aria-label={isFa ? "شبکه‌های اجتماعی" : "Social media profiles"}
    >
      {items.map((item) => {
        const platformLabel = isFa ? item.labelFa : item.labelEn;
        const ariaLabel = isFa
          ? `پروفایل ${platformLabel} (در تب جدید باز می‌شود)`
          : `${platformLabel} profile (opens in new tab)`;

        return (
          <a
            key={item.platform}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ariaLabel}
            title={platformLabel}
            className={buttonClasses}
          >
            <SocialPlatformIcon platform={item.platform} className="h-[18px] w-[18px]" />
          </a>
        );
      })}
    </div>
  );
}

export default SocialLinks;
