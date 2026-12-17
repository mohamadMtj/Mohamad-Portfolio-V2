/**
 * Server-only Telegram notification utility using native fetch.
 * Never import this module in client components.
 */

const TELEGRAM_API_BASE = "https://api.telegram.org";
const DEFAULT_TIMEOUT_MS = 5000;
const MAX_TELEGRAM_TEXT_LENGTH = 4096;

/**
 * Formats a persisted contact submission into a plain-text Telegram message.
 *
 * @param {Object} params
 * @param {string} params.name
 * @param {string} params.email
 * @param {string|null} [params.subject]
 * @param {string} params.message
 * @param {Date|string|null} [params.createdAt]
 * @returns {string}
 */
export function formatContactTelegramMessage({
  name,
  email,
  subject = null,
  message,
  createdAt = null,
}) {
  const timestamp =
    createdAt instanceof Date
      ? createdAt.toISOString()
      : typeof createdAt === "string" && createdAt.trim()
        ? createdAt.trim()
        : new Date().toISOString();

  const lines = [
    "New Contact Message",
    "",
    `Name: ${name}`,
    `Email: ${email}`,
  ];

  if (typeof subject === "string" && subject.trim()) {
    lines.push(`Subject: ${subject.trim()}`);
  }

  lines.push(`Submitted: ${timestamp}`, "", "Message:", String(message ?? ""));

  const fullText = lines.join("\n");
  if (fullText.length <= MAX_TELEGRAM_TEXT_LENGTH) {
    return fullText;
  }

  return `${fullText.slice(0, MAX_TELEGRAM_TEXT_LENGTH - 3)}...`;
}

/**
 * Sends a plain-text Telegram notification for a persisted contact message.
 * Never throws; all configuration, network, timeout, HTTP, and API errors are
 * returned as structured failure results without leaking secrets or PII.
 *
 * @param {Object} contactData
 * @param {string} contactData.name
 * @param {string} contactData.email
 * @param {string|null} [contactData.subject]
 * @param {string} contactData.message
 * @param {Date|string|null} [contactData.createdAt]
 * @param {Object} [options={}]
 * @param {number} [options.timeoutMs=5000]
 * @param {typeof fetch} [options.fetchImpl]
 * @param {NodeJS.ProcessEnv} [options.env]
 * @returns {Promise<{sent: boolean, reason?: string, status?: number}>}
 */
export async function sendContactTelegramNotification(contactData, options = {}) {
  const env = options.env || process.env;
  const botToken = typeof env.TELEGRAM_BOT_TOKEN === "string" ? env.TELEGRAM_BOT_TOKEN.trim() : "";
  const chatId = typeof env.TELEGRAM_CHAT_ID === "string" ? env.TELEGRAM_CHAT_ID.trim() : "";

  if (!botToken || !chatId) {
    return { sent: false, reason: "MISSING_CONFIG" };
  }

  const fetchFn = options.fetchImpl || globalThis.fetch;
  if (typeof fetchFn !== "function") {
    return { sent: false, reason: "FETCH_UNAVAILABLE" };
  }

  const timeoutMs =
    typeof options.timeoutMs === "number" && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_TIMEOUT_MS;

  const text = formatContactTelegramMessage(contactData);
  const endpoint = `${TELEGRAM_API_BASE}/bot${botToken}/sendMessage`;

  const controller = new AbortController();
  let didTimeout = false;
  const timer = setTimeout(() => {
    didTimeout = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetchFn(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { sent: false, reason: "HTTP_ERROR", status: response.status };
    }

    let data = null;
    try {
      data = await response.json();
    } catch {
      return { sent: false, reason: "INVALID_RESPONSE" };
    }

    if (!data || data.ok !== true) {
      return { sent: false, reason: "API_ERROR" };
    }

    return { sent: true };
  } catch (err) {
    if (didTimeout || err?.name === "AbortError") {
      return { sent: false, reason: "TIMEOUT" };
    }
    return { sent: false, reason: "NETWORK_ERROR" };
  } finally {
    clearTimeout(timer);
  }
}
