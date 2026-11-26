import { cn } from "@/lib/utils";

const buttonVariants = {
  primary: "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover active:scale-[0.98] transition-all",
  glow: "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover active:scale-[0.98] glow-subtle-violet border border-primary/40 transition-all",
  secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary-hover active:scale-[0.98] transition-all",
  cyan: "bg-accent text-accent-foreground font-semibold shadow-sm hover:brightness-105 active:scale-[0.98] glow-subtle-cyan transition-all",
  outline: "border border-border-strong bg-surface-glass/60 text-foreground hover:bg-surface-elevated hover:border-primary/40 active:scale-[0.98] transition-all backdrop-blur-sm",
  ghost: "bg-transparent text-text-secondary hover:bg-surface-hover hover:text-foreground active:bg-surface-elevated active:scale-[0.98] transition-all",
  danger: "bg-danger-muted text-danger border border-danger/30 hover:bg-danger/20 active:scale-[0.98] transition-all",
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
