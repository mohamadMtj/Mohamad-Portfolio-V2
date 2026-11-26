/**
 * ARIA Accessibility Utilities for Form Controls.
 * Pure JS helper functions decoupled from JSX rendering.
 */

/**
 * Computes an accessible aria-describedby attribute merging error and external hint IDs without duplicates.
 *
 * @param {string|undefined} id - Field ID
 * @param {boolean} [hasError=false] - Whether the field has a validation error
 * @param {string|undefined} [externalDescribedBy] - Existing aria-describedby string (e.g. hint ID)
 * @returns {string|undefined} - Merged space-separated ID string or undefined
 */
export function mergeAriaDescribedBy(id, hasError = false, externalDescribedBy) {
  const parts = [];

  if (hasError && id) {
    parts.push(`${id}-error`);
  }

  if (externalDescribedBy && typeof externalDescribedBy === "string") {
    for (const token of externalDescribedBy.trim().split(/\s+/)) {
      if (token && !parts.includes(token)) {
        parts.push(token);
      }
    }
  }

  return parts.length > 0 ? parts.join(" ") : undefined;
}

/**
 * Resolves ARIA role and live region semantics based on message severity.
 *
 * @param {"error"|"success"|"warning"|"info"|string} variant
 * @returns {{ role: "alert"|"status", ariaLive: "assertive"|"polite" }}
 */
export function resolveAlertSemantics(variant) {
  const isUrgentError = variant === "error";
  return {
    role: isUrgentError ? "alert" : "status",
    ariaLive: isUrgentError ? "assertive" : "polite",
  };
}
