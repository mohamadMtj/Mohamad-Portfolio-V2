"use client";

import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";

/**
 * Accessible multi-select selector for project technologies.
 * Supports real-time text filter, selected chips with quick removal,
 * badge selection, and graceful empty states.
 *
 * @param {Object} props
 * @param {Array<{id: string, name: string, slug: string, category?: string}>} props.technologies
 * @param {Array<string>} props.selectedIds
 * @param {(ids: Array<string>) => void} props.onChange
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.className=""]
 */
export function TechnologyMultiSelect({
  technologies = [],
  selectedIds = [],
  onChange,
  disabled = false,
  className = "",
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const techMap = useMemo(() => {
    return new Map(technologies.map((t) => [t.id, t]));
  }, [technologies]);

  const selectedTechs = useMemo(() => {
    return selectedIds
      .map((id) => techMap.get(id))
      .filter(Boolean);
  }, [selectedIds, techMap]);

  const filteredTechnologies = useMemo(() => {
    if (!searchTerm.trim()) return technologies;
    const term = searchTerm.trim().toLowerCase();
    return technologies.filter(
      (t) =>
        t.name.toLowerCase().includes(term) ||
        (t.category && t.category.toLowerCase().includes(term)) ||
        t.slug.toLowerCase().includes(term)
    );
  }, [technologies, searchTerm]);

  const toggleTech = (id) => {
    if (disabled || !onChange) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const removeTech = (id) => {
    if (disabled || !onChange) return;
    onChange(selectedIds.filter((item) => item !== id));
  };

  const clearAll = () => {
    if (disabled || !onChange) return;
    onChange([]);
  };

  // ── 1. Empty Database State ───────────────────────────────────────────────
  if (!technologies || technologies.length === 0) {
    return (
      <div className={cn("rounded-md border border-border/60 bg-surface/40 p-4 text-center", className)}>
        <p className="text-xs text-muted">
          هیچ فناوری‌ای در سیستم ثبت نشده است. می‌توانید پروژه را بدون انتخاب فناوری ایجاد کنید.
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {/* ── Search Bar & Clear ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="جستجوی فناوری بر اساس نام یا دسته‌بندی..."
            disabled={disabled}
            className={cn(
              "w-full rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-foreground placeholder:text-muted/60 transition-colors",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:border-accent",
              "disabled:opacity-50 disabled:cursor-not-allowed"
            )}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="پاک کردن جستجو"
              className="absolute inset-y-0 end-0 flex items-center pe-2.5 text-muted hover:text-foreground text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            disabled={disabled}
            className="text-[11px] text-muted hover:text-red-400 transition-colors whitespace-nowrap px-2 py-1 rounded hover:bg-surface"
          >
            حذف همه ({selectedIds.length})
          </button>
        )}
      </div>

      {/* ── Selected Chips ────────────────────────────────────────────────── */}
      {selectedTechs.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 rounded-md bg-surface/60 border border-border/40">
          <span className="text-[11px] text-muted self-center me-1 select-none">
            انتخاب‌شده:
          </span>
          {selectedTechs.map((tech) => (
            <span
              key={tech.id}
              className="inline-flex items-center gap-1 rounded bg-accent/15 text-accent border border-accent/30 px-2 py-0.5 text-xs font-mono"
            >
              <span>{tech.name}</span>
              <button
                type="button"
                onClick={() => removeTech(tech.id)}
                disabled={disabled}
                aria-label={`حذف ${tech.name}`}
                className="hover:text-red-400 ms-0.5 font-bold transition-colors"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* ── Available Options List ────────────────────────────────────────── */}
      <div
        role="group"
        aria-label="لیست فناوری‌ها"
        className="max-h-48 overflow-y-auto rounded-md border border-border bg-surface/30 p-2 flex flex-wrap gap-1.5"
      >
        {filteredTechnologies.length === 0 ? (
          <p className="w-full text-center text-xs text-muted py-3">
            فناوری با نام «{searchTerm}» یافت نشد.
          </p>
        ) : (
          filteredTechnologies.map((tech) => {
            const isSelected = selectedIds.includes(tech.id);
            return (
              <button
                key={tech.id}
                type="button"
                role="checkbox"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={() => toggleTech(tech.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors border select-none",
                  isSelected
                    ? "bg-accent text-accent-foreground border-accent font-medium shadow-sm"
                    : "bg-surface border-border text-foreground hover:border-border-hover hover:bg-surface-hover",
                  disabled && "opacity-50 cursor-not-allowed"
                )}
              >
                <span className="font-mono">{tech.name}</span>
                {tech.category && (
                  <span
                    className={cn(
                      "text-[10px] px-1 rounded",
                      isSelected ? "bg-accent-foreground/20 text-accent-foreground" : "text-muted bg-surface-elevated"
                    )}
                  >
                    {tech.category}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

export default TechnologyMultiSelect;
