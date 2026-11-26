import { cn } from "@/lib/utils";

const cardVariants = {
  default: "bg-surface border-border",
  glass: "bg-surface-glass/80 backdrop-blur-md border-border/80",
  elevated: "bg-surface-elevated border-border-strong",
};

const cardGlows = {
  none: "",
  violet: "hover:border-primary/40 hover:shadow-[var(--glow-primary)]",
  cyan: "hover:border-accent/50 hover:shadow-[var(--glow-accent)]",
};

/**
 * Reusable presentational card component.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card content
 * @param {string} [props.className] - Additional CSS classes
 * @param {boolean} [props.hover=false] - Enables hover elevation and border highlight
 * @param {"default"|"glass"|"elevated"} [props.variant="default"] - Surface variant
 * @param {"none"|"violet"|"cyan"} [props.glow="none"] - Optional ambient border glow on hover
 */
export function Card({
  children,
  className = "",
  hover = false,
  variant = "default",
  glow = "none",
  ...props
}) {
  const variantClass = cardVariants[variant] || cardVariants.default;
  const glowClass = cardGlows[glow] || cardGlows.none;

  return (
    <div
      className={cn(
        "rounded-2xl border p-6 text-foreground",
        variantClass,
        hover &&
          "transition-all duration-300 hover:border-border-strong hover:bg-surface-elevated hover:-translate-y-0.5 hover:shadow-lg",
        glowClass,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
