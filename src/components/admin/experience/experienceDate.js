/**
 * Formats a Date instance or ISO date string into a YYYY-MM-DD value
 * suitable for HTML `<input type="date">`.
 * Returns "" when the input is null, undefined, or invalid.
 *
 * @param {Date|string|null|undefined} value
 * @returns {string}
 */
export function toDateInputValue(value) {
  if (!value) return "";

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return "";
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
  }

  return "";
}
