import {
  createContactMessageWithNotification,
  countRecentSubmissionsByEmail,
  hasDuplicateRecentSubmission,
} from "./contact.repository.js";
import { sendContactTelegramNotification } from "../../lib/telegram.js";

/**
 * Contact Service (Business Logic Layer - Server Only)
 * Enforces validation, honeypot detection, sliding-window rate limiting,
 * duplicate suppression, and atomic persistence.
 */

// Practical email regex compliant with RFC 5322 section 3.4.1 standards
const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

// Strip dangerous non-printable ASCII control characters (keep \t, \n, \r)
const CONTROL_CHARS_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

/**
 * In-memory sliding-window store for rate limiting by email.
 *
 * NOTE:
 * In-memory limits are local to the running Node.js process and reset on process restarts.
 * They are not shared across multi-instance clusters, but provide fast zero-latency first-tier protection.
 */
const IN_MEMORY_STORE = new Map();
const MAX_STORE_ENTRIES = 1000;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_SUBMISSIONS_PER_WINDOW = 5;

/**
 * Opportunistically purges expired entries if the map exceeds maximum capacity.
 */
function cleanExpiredRateLimitEntries() {
  const now = Date.now();
  if (IN_MEMORY_STORE.size > MAX_STORE_ENTRIES) {
    for (const [key, timestamps] of IN_MEMORY_STORE.entries()) {
      const valid = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (valid.length === 0) {
        IN_MEMORY_STORE.delete(key);
      } else {
        IN_MEMORY_STORE.set(key, valid);
      }
    }
  }
}

/**
 * Checks in-memory sliding window for an email key.
 *
 * @param {string} key - Normalized email
 * @returns {{limited: boolean, retryAfter: number}}
 */
function checkInMemoryRateLimit(key) {
  const now = Date.now();
  cleanExpiredRateLimitEntries();

  const timestamps = IN_MEMORY_STORE.get(key) || [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (recent.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    const oldest = recent[0];
    const retryAfter = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000);
    return { limited: true, retryAfter: Math.max(1, retryAfter) };
  }

  return { limited: false, retryAfter: 0 };
}

/**
 * Records an accepted submission into the in-memory sliding window.
 *
 * @param {string} key - Normalized email
 */
function recordInMemorySubmission(key) {
  const now = Date.now();
  const timestamps = IN_MEMORY_STORE.get(key) || [];
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  IN_MEMORY_STORE.set(key, recent);
}

/**
 * Validates and sanitizes contact form fields.
 *
 * @param {Object} input - Raw input object
 * @returns {{isValid: boolean, fieldErrors: Object, sanitized: Object}}
 */
export function validateContactInput(input) {
  const fieldErrors = {};

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      isValid: false,
      fieldErrors: { form: "INVALID_PAYLOAD" },
      sanitized: null,
    };
  }

  // A. Locale validation
  const rawLocale = input.locale;
  const locale = rawLocale === "en" ? "en" : "fa";
  if (rawLocale && rawLocale !== "fa" && rawLocale !== "en") {
    fieldErrors.locale = "INVALID_LOCALE";
  }

  // B. Name validation (2 - 100 chars)
  const rawName = typeof input.name === "string" ? input.name.replace(CONTROL_CHARS_REGEX, "").trim() : "";
  if (!rawName) {
    fieldErrors.name = "REQUIRED";
  } else if (rawName.length < 2) {
    fieldErrors.name = "TOO_SHORT";
  } else if (rawName.length > 100) {
    fieldErrors.name = "TOO_LONG";
  }

  // C. Email validation (max 254 chars, valid RFC 5322 syntax)
  const rawEmail = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!rawEmail) {
    fieldErrors.email = "REQUIRED";
  } else if (rawEmail.length > 254) {
    fieldErrors.email = "TOO_LONG";
  } else if (!EMAIL_REGEX.test(rawEmail)) {
    fieldErrors.email = "INVALID_EMAIL";
  }

  // D. Subject validation (optional, max 150 chars)
  let rawSubject = null;
  if (typeof input.subject === "string" && input.subject.trim()) {
    const cleanSubject = input.subject.replace(CONTROL_CHARS_REGEX, "").trim();
    if (cleanSubject.length > 150) {
      fieldErrors.subject = "TOO_LONG";
    } else {
      rawSubject = cleanSubject;
    }
  }

  // E. Message validation (10 - 5000 chars, normalized line endings)
  let rawMessage = "";
  if (typeof input.message === "string") {
    rawMessage = input.message
      .replace(CONTROL_CHARS_REGEX, "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .trim();
  }

  if (!rawMessage) {
    fieldErrors.message = "REQUIRED";
  } else if (rawMessage.length < 10) {
    fieldErrors.message = "TOO_SHORT";
  } else if (rawMessage.length > 5000) {
    fieldErrors.message = "TOO_LONG";
  }

  // F. Phone validation (optional, max 30 chars)
  let rawPhone = null;
  if (typeof input.phone === "string" && input.phone.trim()) {
    const cleanPhone = input.phone.replace(CONTROL_CHARS_REGEX, "").trim();
    if (cleanPhone.length > 30) {
      fieldErrors.phone = "TOO_LONG";
    } else {
      rawPhone = cleanPhone;
    }
  }

  const isValid = Object.keys(fieldErrors).length === 0;

  return {
    isValid,
    fieldErrors,
    sanitized: isValid
      ? {
          name: rawName,
          email: rawEmail,
          subject: rawSubject,
          message: rawMessage,
          phone: rawPhone,
          locale,
        }
      : null,
  };
}

/**
 * Submits a contact message with honeypot detection, dual-tier rate limiting,
 * duplicate protection, and atomic persistence.
 *
 * @param {Object} input - Raw payload from client
 * @param {Object} [meta={}] - Request metadata (ipAddress, userAgent)
 * @param {Object} [deps={}] - Optional dependency overrides for testing
 * @returns {Promise<{success: boolean, error?: string, fieldErrors?: Object, retryAfter?: number}>}
 */
export async function submitContactMessage(input, meta = {}, deps = {}) {
  const {
    createContact = createContactMessageWithNotification,
    countRecent = countRecentSubmissionsByEmail,
    hasDuplicate = hasDuplicateRecentSubmission,
    notifyTelegram = sendContactTelegramNotification,
  } = deps;

  // 1. Honeypot Trap
  // If the hidden 'website' field is filled, silently discard without logging or storing.
  if (input && typeof input.website === "string" && input.website.trim().length > 0) {
    return { success: true };
  }

  // 2. Field Validation
  const { isValid, fieldErrors, sanitized } = validateContactInput(input);
  if (!isValid) {
    return {
      success: false,
      error: "VALIDATION_ERROR",
      fieldErrors,
    };
  }

  const { name, email, subject, message, phone } = sanitized;

  // 3. Rate Limit Check (In-Memory Tier)
  const inMemoryCheck = checkInMemoryRateLimit(email);
  if (inMemoryCheck.limited) {
    return {
      success: false,
      error: "RATE_LIMITED",
      retryAfter: inMemoryCheck.retryAfter,
    };
  }

  // 4. Rate Limit Check (Database Tier)
  try {
    const dbRecentCount = await countRecent(email, 15);
    if (dbRecentCount >= MAX_SUBMISSIONS_PER_WINDOW) {
      return {
        success: false,
        error: "RATE_LIMITED",
        retryAfter: 900,
      };
    }
  } catch (err) {
    // Database query error: fail gracefully with generic internal error (zero leakage)
    return { success: false, error: "INTERNAL_ERROR" };
  }

  // 5. Duplicate Submission Check (Identical email + message within 2 minutes)
  try {
    const isDuplicate = await hasDuplicate(email, message, 2);
    if (isDuplicate) {
      return {
        success: false,
        error: "DUPLICATE_SUBMISSION",
        retryAfter: 120,
      };
    }
  } catch (err) {
    return { success: false, error: "INTERNAL_ERROR" };
  }

  // 6. Atomic Persistence (ContactMessage + Notification inside a single transaction)
  try {
    const ipAddress = typeof meta.ipAddress === "string" ? meta.ipAddress.slice(0, 45) : null;
    const userAgent = typeof meta.userAgent === "string" ? meta.userAgent.slice(0, 500) : null;

    const persisted = await createContact({
      name,
      email,
      phone,
      subject,
      message,
      ipAddress,
      userAgent,
    });

    // Record submission into in-memory rate limiter after successful persistence
    recordInMemorySubmission(email);

    // 7. Best-effort Telegram notification after DB transaction commits
    try {
      const notifyResult = await notifyTelegram({
        name,
        email,
        subject,
        message,
        createdAt: persisted?.createdAt ?? new Date(),
      });
      if (notifyResult && !notifyResult.sent && notifyResult.reason !== "MISSING_CONFIG") {
        console.warn(`[contact][telegram] Delivery failed: ${notifyResult.reason}`);
      }
    } catch {
      console.warn("[contact][telegram] Unexpected notification error");
    }

    return { success: true };
  } catch (err) {
    // Internal transaction error: return generic error code, no stack trace
    return { success: false, error: "INTERNAL_ERROR" };
  }
}
