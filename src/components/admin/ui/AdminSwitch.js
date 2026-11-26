import { cn } from "@/lib/utils";

/**
 * Accessible toggle switch component following WAI-ARIA APG Switch pattern.
 * Uses <button role="switch"> with aria-labelledby and aria-describedby.
 *
 * @param {Object} props
 * @param {string} props.id - Element ID
 * @param {boolean} [props.checked=false] - Controlled checked state
 * @param {(checked: boolean) => void} [props.onChange] - Change handler
 * @param {string} [props.label] - Label text
 * @param {string} [props.description] - Supplementary text
 * @param {boolean} [props.disabled=false] - Disabled state
 * @param {string} [props.className] - Additional CSS classes
 */
export function AdminSwitch({
  id,
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = "",
  ...props
}) {
  const toggle = () => {
    if (disabled || !onChange) return;
    onChange(!checked);
  };

  const labelId = label ? `${id}-label` : undefined;
  const descId = description ? `${id}-desc` : undefined;

  const ariaLabelledBy = labelId || props["aria-labelledby"] || undefined;
  const ariaDescribedBy = descId || props["aria-describedby"] || undefined;
  const ariaLabel = !ariaLabelledBy ? props["aria-label"] : undefined;

  return (
    <div className={cn("flex items-start justify-between gap-4 py-1", className)}>
      {(label || description) && (
        <div className="select-none">
          {label && (
            <span
              id={labelId}
              onClick={toggle}
              className={cn(
                "text-xs font-medium text-foreground cursor-pointer block",
                disabled && "cursor-not-allowed opacity-50"
              )}
            >
              {label}
            </span>
          )}
          {description && (
            <p id={descId} className="text-[11px] text-muted">
              {description}
            </p>
          )}
        </div>
      )}

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-accent" : "bg-surface-elevated border-border"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-foreground shadow-sm transition duration-200 ease-in-out",
            checked ? "translate-x-4 rtl:-translate-x-4" : "translate-x-0"
          )}
        />
      </button>
    </div>
  );
}

export default AdminSwitch;
