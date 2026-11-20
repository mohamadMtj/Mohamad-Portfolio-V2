"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";

export function AdminHeader({ admin }) {
  const [loggingOut, setLoggingOut] = useState(false);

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
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-surface-elevated/80 px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <Link href="/admin" className="text-base font-bold text-foreground hover:text-accent transition-colors">
          پنل مدیریت سیستم
        </Link>
        <Badge variant="accent" className="text-[11px] px-2 py-0.5">
          {admin?.role === "SUPER_ADMIN" ? "مدیر ارشد" : "مدیر"}
        </Badge>
      </div>

      <div className="flex items-center gap-4">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-muted hover:text-foreground transition-colors flex items-center gap-1.5"
        >
          <span>مشاهده پورتفولیو</span>
          <svg className="w-3.5 h-3.5 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </Link>

        <div className="h-4 w-px bg-border" />

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-foreground">{admin?.username}</span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded border border-border bg-surface px-3 py-1.5 text-xs text-muted hover:text-red-400 hover:border-red-500/30 transition-colors disabled:opacity-50"
          >
            {loggingOut ? "خروج..." : "خروج"}
          </button>
        </div>
      </div>
    </header>
  );
}
