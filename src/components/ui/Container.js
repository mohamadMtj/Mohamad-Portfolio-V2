import { cn } from "@/lib/utils";

/**
 * Responsive layout container that centers content horizontally
 * with consistent viewport padding across breakpoints.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Inner content
 * @param {string} [props.className] - Additional CSS classes
 */
export function Container({
  children,
  className = "",
  ...props
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export default Container;
