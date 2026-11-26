import { cn } from "@/lib/utils";

/**
 * Standardized Admin Page Header.
 *
 * @param {Object} props
 * @param {string} props.title - Page title (H1)
 * @param {string} [props.description] - Subtitle or explanatory text
 * @param {React.ReactNode} [props.actions] - Action buttons or controls slot (e.g. "Create Project")
 * @param {React.ReactNode} [props.breadcrumbs] - Optional breadcrumbs or back link
 * @param {string} [props.className] - Additional CSS classes
 */
export function AdminPageHeader({
  title,
  description,
  actions,
  breadcrumbs,
  className = "",
}) {
  return (
    <header className={cn("border-b border-border pb-5", className)}>
      {breadcrumbs && <div className="mb-2">{breadcrumbs}</div>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">{title}</h1>
          {description && (
            <p className="mt-1 text-xs text-muted sm:text-sm">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2 flex-wrap">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

export default AdminPageHeader;
