/**
 * Server-side configuration for the AI Portfolio Assistant.
 * Supports switching providers cleanly via AI_PROVIDER ("deepseek" | "gemini").
 * Active default provider: DeepSeek (https://api.deepseek.com, model: deepseek-chat).
 * Never exposes API keys to client components or logs.
 */

export const DEFAULT_AI_PROVIDER = "deepseek";
export const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";
export const DEEPSEEK_BASE_URL = "https://api.deepseek.com";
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
 * Resolves the active AI provider identifier safely.
 *
 * @param {string|undefined} rawProvider
 * @returns {"deepseek"|"gemini"}
 */
export function resolveAiProvider(rawProvider) {
  const clean = typeof rawProvider === "string" ? rawProvider.trim().toLowerCase() : "";
  if (clean === "gemini") return "gemini";
  return DEFAULT_AI_PROVIDER;
}

/**
 * Returns the validated AI configuration from server environment variables.
 * Never exposes or logs DEEPSEEK_API_KEY or GEMINI_API_KEY.
 *
 * @param {NodeJS.ProcessEnv} [env=process.env]
 */
export function getAiConfig(env = process.env) {
  const provider = resolveAiProvider(env.AI_PROVIDER);
  const enabled = String(env.AI_ASSISTANT_ENABLED ?? "true").trim().toLowerCase() !== "false";

  const isGemini = provider === "gemini";
  const apiKey = isGemini
    ? (typeof env.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "")
    : (typeof env.DEEPSEEK_API_KEY === "string" ? env.DEEPSEEK_API_KEY.trim() : "");

  const rawModel = isGemini
    ? (typeof env.GEMINI_MODEL === "string" ? env.GEMINI_MODEL.trim() : "")
    : (typeof env.DEEPSEEK_MODEL === "string" ? env.DEEPSEEK_MODEL.trim() : "");

  const model = rawModel || (isGemini ? DEFAULT_FREE_TIER_MODEL : DEFAULT_DEEPSEEK_MODEL);
  const baseUrl = isGemini
    ? "https://generativelanguage.googleapis.com"
    : DEEPSEEK_BASE_URL;

  return {
    enabled,
    provider,
    apiKey,
    hasApiKey: apiKey.length > 0,
    model,
    baseUrl,
    maxOutputTokens: parseBoundedInt(env.AI_MAX_OUTPUT_TOKENS, 800, 64, 2048),
    maxHistoryMessages: parseBoundedInt(env.AI_MAX_HISTORY_MESSAGES, 10, 0, 20),
    maxMessageLength: parseBoundedInt(env.AI_MAX_MESSAGE_LENGTH, 2000, 50, 4000),
    timeoutMs: REQUEST_TIMEOUT_MS,
    maxTotalInputChars: MAX_TOTAL_INPUT_CHARS,
  };
}
