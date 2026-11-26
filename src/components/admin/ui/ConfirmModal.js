"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible confirmation modal for destructive or important actions.
 * Supports focus trapping, initial focus management, focus restoration,
 * Escape key dismissal, and loading-state protection.
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Visibility state
 * @param {() => void} props.onClose - Cancel / close handler
 * @param {() => void} props.onConfirm - Action confirmation handler
 * @param {string} props.title - Modal heading
 * @param {React.ReactNode} [props.description] - Detailed explanation or warning
 * @param {string} [props.confirmLabel="تأیید"] - Primary button label
 * @param {string} [props.cancelLabel="انصراف"] - Cancel button label
 * @param {boolean} [props.isDanger=false] - Whether confirmation is destructive
 * @param {boolean} [props.isLoading=false] - Async action loading indicator
 */
export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "تأیید",
  cancelLabel = "انصراف",
  isDanger = false,
  isLoading = false,
}) {
  const modalRef = useRef(null);
  const triggerElementRef = useRef(null);

  // Keep latest mutable references to reactive props for keydown listeners
  // so the focus lifecycle effect does not re-run and tear down when they change.
  const stateRef = useRef({ isLoading, onClose });
  useEffect(() => {
    stateRef.current = { isLoading, onClose };
  }, [isLoading, onClose]);

  // Effect 1: Focus management lifecycle — strictly depends on [isOpen]
  useEffect(() => {
    if (!isOpen) return;

    // 1. Capture the element that held focus before the modal opened
    if (typeof document !== "undefined") {
      triggerElementRef.current = document.activeElement;
    }

    // 2. Set initial focus into the dialog (Cancel button by default for safety)
    const focusTimeout = setTimeout(() => {
      if (!modalRef.current) return;
      const focusable = modalRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        modalRef.current.focus();
      }
    }, 0);

    return () => {
      clearTimeout(focusTimeout);

      // Restore focus to the invoking element ONLY when isOpen transitions to false / unmounts
      if (
        triggerElementRef.current &&
        typeof triggerElementRef.current.focus === "function"
      ) {
        triggerElementRef.current.focus();
      }
    };
  }, [isOpen]);

  // Effect 2: Global keyboard handling (Escape dismissal & circular focus trapping)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        if (!stateRef.current.isLoading && typeof stateRef.current.onClose === "function") {
          stateRef.current.onClose();
        }
        return;
      }

      if (e.key === "Tab") {
        if (!modalRef.current) return;
        const focusable = Array.from(
          modalRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) {
          e.preventDefault();
          if (document.activeElement !== modalRef.current) {
            modalRef.current.focus();
          }
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          // Shift + Tab: reverse wrap from first to last
          if (
            document.activeElement === first ||
            !modalRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else {
          // Tab: wrap from last to first
          if (
            document.activeElement === last ||
            !modalRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={cn(
          "w-full max-w-md rounded-2xl border border-border bg-surface-elevated p-6 shadow-2xl",
          "focus:outline-none"
        )}
      >
        <h2 id="confirm-modal-title" className="text-base font-bold text-foreground">
          {title}
        </h2>

        {description && (
          <div className="mt-2 text-xs text-muted leading-relaxed">
            {description}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>

          <Button
            type="button"
            variant={isDanger ? "danger" : "primary"}
            size="sm"
            onClick={onConfirm}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
