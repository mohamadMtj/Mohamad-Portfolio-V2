import { cn } from "@/lib/utils";
import { resolveAlertSemantics } from "./ariaUtils";

/**
 * Standardized alert banner for notifications, validation feedback, and errors.
 * Uses appropriate semantic roles and live regions based on severity:
 * - Urgent errors use role="alert" with assertive announcement.
 * - Informational, warning, and success messages use role="status" with polite announcement.
 *
 * @param {Object} props
 * @param {"error"|"success"|"warning"|"info"} [props.variant="info"]
 * @param {string} [props.title]
 * @param {React.ReactNode} props.children
 * @param {() => void} [props.onDismiss]
 * @param {string} [props.className]
 */
export function AlertBanner({
  variant = "info",
  title,
  children,
  onDismiss,
  className = "",
}) {
  const { role, ariaLive } = resolveAlertSemantics(variant);

  const variantStyles = {
    error: "border-red-500/20 bg-red-500/10 text-red-400",
    success: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    warning: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    info: "border-accent/20 bg-accent/10 text-accent",
  };

  return (
    <div
      role={role}
      aria-live={ariaLive}
      className={cn(
        "flex items-start justify-between gap-3 rounded-md border p-3.5 text-xs",
        variantStyles[variant] || variantStyles.info,
        className
      )}
    >
      <div className="flex-1 space-y-0.5">
        {title && <div className="font-semibold">{title}</div>}
        <div className="leading-relaxed">{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="بستن پیام"
          className="rounded p-1 text-current opacity-70 hover:opacity-100 transition-opacity"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

export default AlertBanner;
