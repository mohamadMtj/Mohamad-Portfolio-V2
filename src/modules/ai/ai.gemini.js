import { GoogleGenAI } from "@google/genai";

/**
 * Isolated Google Gemini Developer API client (Free Tier only).
 * - Uses official @google/genai SDK.
 * - Never enables Vertex AI, Google Search grounding, or billable tools.
 * - Never retries on quota, auth, or model-availability errors.
 * - Sanitizes all provider errors so API keys and internal traces never leak.
 */

export class GeminiClientError extends Error {
  /**
   * @param {string} code
   * @param {number} status
   */
  constructor(code, status = 502) {
    super(code);
    this.name = "GeminiClientError";
    this.code = code;
    this.status = status;
  }
}

/**
 * Maps raw @google/genai / HTTP errors into safe internal error codes.
 *
 * @param {any} err
 * @returns {GeminiClientError}
 */
export function mapGeminiProviderError(err) {
  if (err instanceof GeminiClientError) return err;

  const status = Number(err?.status ?? err?.statusCode ?? err?.code ?? 0);
  const rawMsg = String(err?.message || "").toLowerCase();

  if (err?.name === "AbortError" || rawMsg.includes("abort")) {
    return new GeminiClientError("ABORTED", 499);
  }
  if (rawMsg.includes("timeout") || rawMsg.includes("timed out")) {
    return new GeminiClientError("TIMEOUT", 504);
  }
  if (
    status === 401 ||
    status === 403 ||
    rawMsg.includes("api key not valid") ||
    rawMsg.includes("invalid api key") ||
    rawMsg.includes("api_key_invalid") ||
    rawMsg.includes("permission denied")
  ) {
    return new GeminiClientError("INVALID_API_KEY", 503);
  }
  if (
    status === 429 ||
    rawMsg.includes("quota") ||
    rawMsg.includes("resource_exhausted") ||
    rawMsg.includes("resource exhausted") ||
    rawMsg.includes("rate limit")
  ) {
    return new GeminiClientError("QUOTA_EXHAUSTED", 429);
  }
  if (
    status === 404 ||
    (rawMsg.includes("model") && (rawMsg.includes("not found") || rawMsg.includes("not supported")))
  ) {
    return new GeminiClientError("MODEL_UNAVAILABLE", 503);
  }
  if (status >= 500 || rawMsg.includes("unavailable") || rawMsg.includes("overloaded")) {
    return new GeminiClientError("PROVIDER_OUTAGE", 503);
  }

  return new GeminiClientError("PROVIDER_OUTAGE", 502);
}

/**
 * Streams text chunks from Google Gemini Developer API using stateless generation.
 *
 * @param {Object} params
 * @param {string} params.apiKey
 * @param {string} params.model
 * @param {string} params.systemInstruction
 * @param {Array<{role: "user"|"model", parts: Array<{text: string}>}>} params.contents
 * @param {number} params.maxOutputTokens
 * @param {AbortSignal} [params.abortSignal]
 * @param {any} [params.clientOverride] - Optional mock client for unit tests
 * @returns {AsyncGenerator<string, void, unknown>}
 */
export async function* streamGeminiResponse({
  apiKey,
  model,
  systemInstruction,
  contents,
  maxOutputTokens,
  abortSignal,
  clientOverride = null,
}) {
  if (!apiKey) {
    throw new GeminiClientError("MISSING_API_KEY", 503);
  }
  if (!model) {
    throw new GeminiClientError("MODEL_UNAVAILABLE", 503);
  }

  const ai = clientOverride || new GoogleGenAI({ apiKey });

  let stream;
  try {
    stream = await ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction,
        maxOutputTokens,
        temperature: 0.6,
        ...(abortSignal ? { abortSignal } : {}),
      },
    });
  } catch (err) {
    throw mapGeminiProviderError(err);
  }

  try {
    for await (const chunk of stream) {
      if (abortSignal?.aborted) {
        throw new GeminiClientError("ABORTED", 499);
      }
      const text = typeof chunk?.text === "string" ? chunk.text : "";
      if (text) {
        yield text;
      }
    }
  } catch (err) {
    throw mapGeminiProviderError(err);
  }
}
