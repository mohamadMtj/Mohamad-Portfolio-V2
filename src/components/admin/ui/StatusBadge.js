import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

/**
 * Standardized status badge for PublishStatus and MessageStatus.
 *
 * @param {Object} props
 * @param {"PUBLISHED"|"DRAFT"|"ARCHIVED"|"UNREAD"|"READ"|"SPAM"|string} props.status
 * @param {string} [props.className]
 */
export function StatusBadge({ status, className = "" }) {
  const normalized = (status || "").toUpperCase();

  switch (normalized) {
    case "PUBLISHED":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400",
            className
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          منتشر شده
        </span>
      );

    case "DRAFT":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-400",
            className
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
          پیش‌نویس
        </span>
      );

    case "ARCHIVED":
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-2 py-0.5 text-[10px] font-medium text-muted",
            className
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-muted" aria-hidden="true" />
          بایگانی
        </span>
      );

    case "UNREAD":
      return (
        <Badge variant="accent" className={cn("text-[10px] px-2 py-0.5", className)}>
          خوانده‌نشده
        </Badge>
      );

    case "READ":
      return (
        <Badge variant="muted" className={cn("text-[10px] px-2 py-0.5", className)}>
          خوانده‌شده
        </Badge>
      );

    default:
      return (
        <Badge variant="default" className={cn("text-[10px] px-2 py-0.5", className)}>
          {status}
        </Badge>
      );
  }
}

export default StatusBadge;
