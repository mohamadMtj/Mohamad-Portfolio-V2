import { cn } from "@/lib/utils";

const badgeVariants = {
  default: "border-border bg-surface text-foreground",
  primary: "border-primary/30 bg-primary-muted text-primary",
  secondary: "border-secondary/30 bg-secondary-muted text-secondary-foreground",
  accent: "border-accent/40 bg-accent-muted text-foreground",
  muted: "border-border bg-surface-elevated text-text-secondary",
  glow: "border-primary/35 bg-primary-muted text-primary glow-subtle-violet",
  cyan: "border-accent/45 bg-accent-muted text-foreground glow-subtle-cyan",
  success: "border-success/30 bg-success-muted text-success",
  tech: "border-border/80 bg-surface-elevated/90 text-foreground/90 font-mono text-[11px] px-2 py-0.5 shadow-xs",
};

/**
 * Reusable badge component for tags, statuses, and indicators.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Badge label or content
 * @param {string} [props.className] - Additional CSS classes
 * @param {"default"|"primary"|"secondary"|"accent"|"muted"} [props.variant="default"] - Visual style variant
 */
export function Badge({
  children,
  className = "",
  variant = "default",
  ...props
}) {
  const variantClass = badgeVariants[variant] || badgeVariants.default;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
        variantClass,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;
