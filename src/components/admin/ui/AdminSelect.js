import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { mergeAriaDescribedBy } from "./ariaUtils";

/**
 * Accessible Admin select dropdown.
 *
 * @param {Object} props
 * @param {Array<{value: string|number, label: string, disabled?: boolean}>} [props.options=[]]
 */
export const AdminSelect = forwardRef(function AdminSelect(
  {
    id,
    name,
    value,
    defaultValue,
    onChange,
    options = [],
    disabled = false,
    required = false,
    hasError = false,
    placeholder,
    className = "",
    children,
    ...props
  },
  ref
) {
  const ariaDescribedBy = mergeAriaDescribedBy(
    id,
    hasError,
    props["aria-describedby"]
  );

  return (
    <div className="relative">
      <select
        ref={ref}
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        disabled={disabled}
        required={required}
        aria-invalid={hasError ? "true" : undefined}
        aria-describedby={ariaDescribedBy}
        className={cn(
          "w-full appearance-none rounded-md border bg-surface px-3.5 py-2 pe-8 text-sm text-foreground transition-colors",
          "focus-visible:outline-none focus-visible:ring-1",
          "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface/50",
          hasError
            ? "border-red-500/50 focus-visible:border-red-500 focus-visible:ring-red-500/30"
            : "border-border focus-visible:border-accent focus-visible:ring-accent",
          className
        )}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      <div className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-3 text-muted">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
});

export default AdminSelect;
