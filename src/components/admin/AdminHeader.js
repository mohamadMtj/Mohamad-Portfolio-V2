"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { ADMIN_NAV_ITEMS } from "./adminNavConfig";
import { AdminNavIcon } from "./AdminSidebar";
import { cn } from "@/lib/utils";

export function AdminHeader({ admin }) {
  const [loggingOut, setLoggingOut] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await fetch("/api/admin/auth/logout", {
        method: "POST",
        headers: {
          Origin: window.location.origin,
        },
      });
    } catch {
      // Safe fallback: proceed with navigation regardless
    } finally {
      window.location.href = "/admin/login";
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-surface-elevated/80 px-4 sm:px-6 backdrop-blur-md">
        <div className="flex items-center gap-3">
          {/* Mobile menu toggle */}
          <button
            type="button"
            aria-expanded={isMobileMenuOpen}
            aria-controls="admin-mobile-navigation"
            aria-label={isMobileMenuOpen ? "بستن منو" : "باز کردن منوی ناوبری مدیریت"}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-border p-2 text-muted hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {isMobileMenuOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>

          <Link href="/admin" className="text-sm sm:text-base font-bold text-foreground hover:text-accent transition-colors">
            پنل مدیریت سیستم
          </Link>
          <Badge variant="accent" className="hidden sm:inline-flex text-[11px] px-2 py-0.5">
            {admin?.role === "SUPER_ADMIN" ? "مدیر ارشد" : "مدیر"}
          </Badge>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted hover:text-foreground transition-colors flex items-center gap-1.5"
          >
            <span className="hidden sm:inline">مشاهده پورتفولیو</span>
            <span className="sm:hidden">سایت</span>
            <svg className="w-3.5 h-3.5 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </Link>

          <div className="h-4 w-px bg-border" />

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-foreground hidden sm:inline">{admin?.username}</span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded border border-border bg-surface px-2.5 sm:px-3 py-1.5 text-xs text-muted hover:text-red-400 hover:border-red-500/30 transition-colors disabled:opacity-50"
            >
              {loggingOut ? "خروج..." : "خروج"}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div
          id="admin-mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="منوی ناوبری موبایل مدیریت"
          className="md:hidden fixed inset-x-0 top-16 bottom-0 z-40 bg-background/95 backdrop-blur-md p-4 flex flex-col border-b border-border"
        >
          <div className="mb-4 px-2 flex items-center justify-between border-b border-border/60 pb-3">
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">
              بخش‌های مدیریت سیستم
            </span>
            <Badge variant="accent" className="text-[10px] px-1.5 py-0.5">
              {admin?.username}
            </Badge>
          </div>

          <nav className="space-y-1.5 flex-1" aria-label="ناوبری موبایل">
            {ADMIN_NAV_ITEMS.map((item) => {
              if (!item.available || !item.href) {
                return (
                  <div
                    key={item.id}
                    aria-disabled="true"
                    className="flex items-center justify-between rounded-lg px-3.5 py-2.5 text-xs font-medium text-muted/50 cursor-not-allowed select-none bg-surface/30"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-muted/40">
                        <AdminNavIcon name={item.icon} />
                      </span>
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="rounded bg-surface px-1.5 py-0.5 text-[9px] text-muted/60 border border-border/50">
                        {item.badge}
                      </span>
                    )}
                  </div>
                );
              }

              const isActive = item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || (Boolean(item.href) && pathname.startsWith(item.href + "/"));

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-surface-elevated text-accent font-semibold border-r-2 border-accent"
                      : "text-foreground/80 hover:bg-surface hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className={cn(isActive ? "text-accent" : "text-muted")}>
                      <AdminNavIcon name={item.icon} />
                    </span>
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-border pt-4 px-2">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="w-full rounded-lg border border-red-500/20 bg-red-500/10 py-2.5 text-xs text-red-400 font-medium hover:bg-red-500/20 transition-colors disabled:opacity-50"
            >
              {loggingOut ? "در حال خروج..." : "خروج از حساب مدیریت"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default AdminHeader;
