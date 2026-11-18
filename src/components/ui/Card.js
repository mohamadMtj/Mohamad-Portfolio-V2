import { cn } from "@/lib/utils";

/**
 * Reusable presentational card component.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Card content
 * @param {string} [props.className] - Additional CSS classes
 * @param {boolean} [props.hover=false] - Enables hover elevation and border highlight
 */
export function Card({
  children,
  className = "",
  hover = false,
  ...props
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-6 text-foreground",
        hover &&
          "transition-all duration-200 hover:border-border-strong hover:bg-surface-elevated hover:shadow-md",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
