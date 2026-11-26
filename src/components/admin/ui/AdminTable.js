import { cn } from "@/lib/utils";

/**
 * Reusable Admin Table compound components.
 */

export function AdminTable({ children, className = "" }) {
  return (
    <div className={cn("overflow-x-auto rounded-xl border border-border bg-surface-elevated/60 shadow-sm", className)}>
      <table className="w-full text-right text-xs">
        {children}
      </table>
    </div>
  );
}

export function AdminTableHeader({ children, className = "" }) {
  return (
    <thead className={cn("border-b border-border bg-surface/60 text-muted", className)}>
      {children}
    </thead>
  );
}

export function AdminTableBody({ children, className = "" }) {
  return (
    <tbody className={cn("divide-y divide-border/60", className)}>
      {children}
    </tbody>
  );
}

export function AdminTableRow({ children, className = "", onClick }) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        "transition-colors hover:bg-surface/40",
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </tr>
  );
}

export function AdminTableHead({ children, className = "" }) {
  return (
    <th scope="col" className={cn("py-3.5 px-4 font-semibold text-foreground/80", className)}>
      {children}
    </th>
  );
}

export function AdminTableCell({ children, className = "" }) {
  return (
    <td className={cn("py-3.5 px-4 text-foreground/90 align-middle", className)}>
      {children}
    </td>
  );
}

export function AdminTableEmpty({ colSpan = 4, message = "موردی برای نمایش یافت نشد.", children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-12 px-4 text-center">
        {children || (
          <div className="flex flex-col items-center justify-center space-y-2">
            <svg
              className="h-8 w-8 text-muted/60"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <p className="text-xs text-muted">{message}</p>
          </div>
        )}
      </td>
    </tr>
  );
}
