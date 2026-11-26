const PUBLIC_EMAIL_REGEX = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/**
 * Validates and normalizes a public email address from CMS/profile data.
 * Returns null if the email is missing, malformed, or unsafe.
 *
 * @param {unknown} rawEmail
 * @returns {string|null}
 */
export function sanitizePublicEmail(rawEmail) {
  if (typeof rawEmail !== "string") return null;
  const trimmed = rawEmail.trim();
  if (!trimmed || trimmed.length > 254) return null;
  if (/[\r\n]/.test(trimmed)) return null;
  if (!PUBLIC_EMAIL_REGEX.test(trimmed)) return null;
  return trimmed;
}

/**
 * Builds a Gmail Compose URL pre-filling the recipient (`to`) without sending automatically.
 * Returns null if the email address is missing or invalid.
 *
 * @param {unknown} rawEmail
 * @returns {string|null}
 */
export function buildGmailComposeUrl(rawEmail) {
  const validEmail = sanitizePublicEmail(rawEmail);
  if (!validEmail) return null;
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(validEmail)}`;
}
