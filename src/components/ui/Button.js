import { cn } from "@/lib/utils";

const buttonVariants = {
  primary: "bg-primary text-foreground shadow-sm hover:bg-primary-hover active:opacity-90",
  secondary: "bg-secondary text-foreground shadow-sm hover:bg-secondary-hover active:opacity-90",
  outline: "border border-border bg-transparent text-foreground hover:bg-surface-hover active:bg-surface-elevated",
  ghost: "bg-transparent text-muted hover:bg-surface-hover hover:text-foreground active:bg-surface-elevated",
};

const buttonSizes = {
  sm: "rounded-lg px-3 py-1.5 text-xs gap-1.5",
  md: "rounded-xl px-4 py-2 text-sm gap-2",
  lg: "rounded-xl px-6 py-2.5 text-base sm:py-3 gap-2.5",
};

const spinnerSizes = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

/**
 * Reusable, accessible native button component for actions.
 *
 * NOTE: For navigation, use Next.js <Link> separately. This component
 * intentionally enforces semantic <button> behavior and does not provide
 * polymorphic anchor abstraction.
 */
export function Button({
  children,
  className = "",
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  isLoading = false,
  ...props
}) {
  const variantClass = buttonVariants[variant] || buttonVariants.primary;
  const sizeClass = buttonSizes[size] || buttonSizes.md;
  const spinnerClass = spinnerSizes[size] || spinnerSizes.md;

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading ? "true" : undefined}
      className={cn(
        "inline-flex cursor-pointer select-none items-center justify-center font-medium transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        variantClass,
        sizeClass,
        className
      )}
      {...props}
    >
      {isLoading && (
        <svg
          className={cn("animate-spin -ms-0.5 text-current", spinnerClass)}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}

export default Button;
