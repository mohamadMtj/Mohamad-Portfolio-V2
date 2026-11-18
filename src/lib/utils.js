/**
 * Combines class names from strings, numbers, arrays, and conditional objects.
 * Filters out falsy values (null, undefined, false, empty strings, 0).
 *
 * IMPORTANT LIMITATION:
 * This is a lightweight native class combiner. It does NOT resolve conflicting Tailwind CSS classes
 * (for example, cn("p-4", "p-8") returns "p-4 p-8"). When conflicting utility overrides are needed,
 * manage them explicitly in component prop compositions.
 *
 * @param {...any} inputs - Class values, arrays, or condition objects to combine
 * @returns {string} Space-separated class string
 */
export function cn(...inputs) {
  const classes = [];

  function process(item) {
    if (!item) return;

    if (typeof item === "string" || typeof item === "number") {
      classes.push(item);
    } else if (Array.isArray(item)) {
      for (const entry of item) {
        process(entry);
      }
    } else if (typeof item === "object") {
      for (const [key, val] of Object.entries(item)) {
        if (val && key) {
          classes.push(key);
        }
      }
    }
  }

  for (const input of inputs) {
    process(input);
  }

  return classes.join(" ").trim();
}

export default cn;
