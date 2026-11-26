import { cn } from "@/lib/utils";

/**
 * Accessible form field wrapper providing label, description/hint, and error message.
 *
 * @param {Object} props
 * @param {string} props.id - Target input ID
 * @param {string} props.label - Field label
 * @param {boolean} [props.required=false] - Whether the field is mandatory
 * @param {string} [props.hint] - Supplementary helper text
 * @param {string} [props.error] - Validation error message
 * @param {React.ReactNode} props.children - Input / control element
 * @param {string} [props.className] - Additional CSS classes
 */
export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className = "",
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="block text-xs font-medium text-foreground select-none"
        >
          {label}
          {required && (
            <span className="ms-1 text-accent" title="الزامی" aria-hidden="true">
              *
            </span>
          )}
        </label>
      </div>

      {children}

      {hint && !error && (
        <p id={hintId} className="text-[11px] text-muted">
          {hint}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export default FormField;
