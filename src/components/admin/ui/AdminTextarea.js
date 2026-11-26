import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { mergeAriaDescribedBy } from "./ariaUtils";

/**
 * Accessible Admin multi-line textarea component.
 */
export const AdminTextarea = forwardRef(function AdminTextarea(
  {
    id,
    name,
    value,
    defaultValue,
    onChange,
    placeholder,
    rows = 4,
    disabled = false,
    required = false,
    hasError = false,
    dir,
    className = "",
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
    <textarea
      ref={ref}
      id={id}
      name={name}
      rows={rows}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      required={required}
      dir={dir}
      aria-invalid={hasError ? "true" : undefined}
      aria-describedby={ariaDescribedBy}
      className={cn(
        "w-full rounded-md border px-3.5 py-2.5 text-sm bg-surface text-foreground transition-colors resize-y",
        "focus-visible:outline-none focus-visible:ring-1",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface/50",
        hasError
          ? "border-red-500/50 focus-visible:border-red-500 focus-visible:ring-red-500/30"
          : "border-border focus-visible:border-accent focus-visible:ring-accent",
        dir === "ltr" && "font-mono text-left tracking-wide",
        className
      )}
      {...props}
    />
  );
});

export default AdminTextarea;
