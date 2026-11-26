/**
 * Strict Free-Tier-only configuration for the AI Portfolio Assistant.
 * Uses only Google Gemini Developer API (never Vertex AI, never paid fallback,
 * never Google Search grounding or billable tools).
 */

export const DEFAULT_FREE_TIER_MODEL = "gemini-3.8-flash";
export const REQUEST_TIMEOUT_MS = 25000;
export const MAX_TOTAL_INPUT_CHARS = 12000;

/**
 * Parses a positive integer environment variable within safe inclusive bounds.
 *
 * @param {string|undefined} rawValue
 * @param {number} fallback
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function parseBoundedInt(rawValue, fallback, min, max) {
  if (rawValue === undefined || rawValue === null || rawValue === "") {
    return fallback;
  }
  const parsed = Number.parseInt(String(rawValue).trim(), 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

/**
 * Returns the validated AI configuration from server environment variables.
 * Never exposes or logs GEMINI_API_KEY.
 *
 * @param {NodeJS.ProcessEnv} [env=process.env]
 */
export function getAiConfig(env = process.env) {
  const apiKey = typeof env.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "";
  const rawModel = typeof env.GEMINI_MODEL === "string" ? env.GEMINI_MODEL.trim() : "";
  const model = rawModel || DEFAULT_FREE_TIER_MODEL;
  const enabled = String(env.AI_ASSISTANT_ENABLED ?? "true").trim().toLowerCase() !== "false";

  return {
    enabled,
    apiKey,
    hasApiKey: apiKey.length > 0,
    model,
    maxOutputTokens: parseBoundedInt(env.AI_MAX_OUTPUT_TOKENS, 800, 64, 2048),
    maxHistoryMessages: parseBoundedInt(env.AI_MAX_HISTORY_MESSAGES, 10, 0, 20),
    maxMessageLength: parseBoundedInt(env.AI_MAX_MESSAGE_LENGTH, 2000, 50, 4000),
    timeoutMs: REQUEST_TIMEOUT_MS,
    maxTotalInputChars: MAX_TOTAL_INPUT_CHARS,
  };
}
