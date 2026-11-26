import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import { mergeAriaDescribedBy } from "./ariaUtils";

/**
 * Accessible Admin text input component.
 * Supports focus ring, error styling, LTR direction override, prefix/suffix adornments,
 * and intelligent aria-describedby merging.
 */
export const AdminInput = forwardRef(function AdminInput(
  {
    id,
    name,
    type = "text",
    value,
    defaultValue,
    onChange,
    placeholder,
    disabled = false,
    required = false,
    hasError = false,
    dir, // e.g. "ltr" for slugs, code, urls
    prefix,
    suffix,
    className = "",
    ...props
  },
  ref
) {
  const isInputAdorned = Boolean(prefix || suffix);
  const ariaDescribedBy = mergeAriaDescribedBy(
    id,
    hasError,
    props["aria-describedby"]
  );

  const inputElement = (
    <input
      ref={ref}
      id={id}
      name={name}
      type={type}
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
        "w-full rounded-md border px-3.5 py-2 text-sm bg-surface text-foreground transition-colors",
        "focus-visible:outline-none focus-visible:ring-1",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-surface/50",
        hasError
          ? "border-red-500/50 focus-visible:border-red-500 focus-visible:ring-red-500/30"
          : "border-border focus-visible:border-accent focus-visible:ring-accent",
        dir === "ltr" && "font-mono text-left tracking-wide",
        isInputAdorned && prefix && "ps-10",
        isInputAdorned && suffix && "pe-10",
        className
      )}
      {...props}
    />
  );

  if (!isInputAdorned) {
    return inputElement;
  }

  return (
    <div dir={dir} className="relative flex items-center">
      {prefix && (
        <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-muted text-xs">
          {prefix}
        </div>
      )}
      {inputElement}
      {suffix && (
        <div className="pointer-events-none absolute inset-y-0 end-0 flex items-center pe-3 text-muted text-xs">
          {suffix}
        </div>
      )}
    </div>
  );
});

export default AdminInput;
