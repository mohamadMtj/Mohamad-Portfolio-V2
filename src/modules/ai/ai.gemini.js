import { GoogleGenAI } from "@google/genai";

/**
 * Isolated Google Gemini Developer API client (Free Tier only).
 * - Uses official @google/genai SDK.
 * - Never enables Vertex AI, Google Search grounding, or billable tools.
 * - Never retries on quota, auth, or model-availability errors.
 * - Sanitizes all provider errors so API keys and internal traces never leak.
 */

const MAX_DIAGNOSTIC_MESSAGE_LENGTH = 500;
export const DEFAULT_RETRY_DELAY_MS = 700;
const MAX_TRANSIENT_RETRIES = 1;

const TRANSIENT_HTTP_STATUSES = new Set([429, 500, 502, 503, 504]);
const PERMANENT_HTTP_STATUSES = new Set([400, 401, 403, 404, 422]);
const TRANSIENT_NETWORK_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EPIPE",
  "EAI_AGAIN",
  "ENOTFOUND",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET",
]);

/**
 * Redacts API keys, auth headers, bearer tokens, and query secrets from error messages.
 *
 * @param {unknown} rawMessage
 * @param {string[]} [secretValues]
 * @returns {string}
 */
export function sanitizeGeminiDiagnosticMessage(rawMessage, secretValues = []) {
  let msg = typeof rawMessage === "string" ? rawMessage : String(rawMessage ?? "");
  if (!msg) return "";

  for (const secret of secretValues) {
    if (typeof secret === "string" && secret.length >= 6) {
      msg = msg.split(secret).join("[REDACTED_API_KEY]");
    }
  }

  msg = msg
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/\bAQ\.[A-Za-z0-9_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/\bsk-[A-Za-z0-9_-]{12,}/g, "[REDACTED_API_KEY]")
    .replace(/([?&](?:key|api_key|apiKey|token|access_token)=)[^&\s"'`}]+/gi, "$1[REDACTED]")
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(
      /((?:x-goog-api-key|authorization|proxy-authorization|cookie|set-cookie)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}\]]+)/gi,
      "$1[REDACTED]"
    )
    .replace(/\s+/g, " ")
    .trim();

  if (msg.length > MAX_DIAGNOSTIC_MESSAGE_LENGTH) {
    return `${msg.slice(0, MAX_DIAGNOSTIC_MESSAGE_LENGTH)}...`;
  }
  return msg;
}

/**
 * Builds a sanitized, header-free diagnostic summary for server-side logging.
 *
 * @param {any} err
 * @param {{ phase?: string, model?: string, mappedCode?: string, mappedStatus?: number, secretValues?: string[] }} [meta]
 * @returns {Record<string, any>}
 */
export function buildGeminiDiagnosticRecord(err, meta = {}) {
  const secretValues = Array.isArray(meta.secretValues) ? meta.secretValues : [];
  const rawStatus = err?.status ?? err?.statusCode;
  const httpStatus = Number.isFinite(Number(rawStatus)) ? Number(rawStatus) : null;
  const sdkCode =
    typeof err?.code === "string" || typeof err?.code === "number" ? err.code : null;
  const cause = err?.cause;
  const errorCode = meta.errorCode || meta.mappedCode || sdkCode || null;

  return {
    ...(meta.provider ? { provider: meta.provider } : {}),
    phase: meta.phase || "unknown",
    model: meta.model || null,
    errorClass: err ? err?.constructor?.name || err?.name || typeof err : null,
    errorName: typeof err?.name === "string" ? err.name : null,
    errorCode,
    httpStatus,
    sdkCode,
    causeClass: cause ? cause?.constructor?.name || cause?.name || typeof cause : null,
    causeCode: cause?.code ?? cause?.errno ?? null,
    causeMessage: cause?.message
      ? sanitizeGeminiDiagnosticMessage(cause.message, secretValues)
      : null,
    message: err ? sanitizeGeminiDiagnosticMessage(err?.message, secretValues) : null,
    mappedCode: meta.mappedCode || null,
    mappedStatus: typeof meta.mappedStatus === "number" ? meta.mappedStatus : null,
    timedOut: Boolean(meta.timedOut),
    ...(typeof meta.attempt === "number" ? { attempt: meta.attempt } : {}),
    ...(meta.retryOutcome ? { retryOutcome: meta.retryOutcome } : {}),
  };
}

/**
 * Logs sanitized Gemini error diagnostics to server stderr without leaking secrets.
 *
 * @param {any} err
 * @param {{ phase?: string, model?: string, mappedCode?: string, mappedStatus?: number, secretValues?: string[] }} [meta]
 */
export function logGeminiDiagnosticError(err, meta = {}) {
  const record = buildGeminiDiagnosticRecord(err, meta);
  console.error("[AI][GeminiDiagnostic]", JSON.stringify(record));
}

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
 * Determines whether a Gemini failure is transient and safe to retry once.
 * Never retries permanent 4xx errors, invalid API keys, aborts, or timeouts.
 *
 * @param {any} err
 * @param {GeminiClientError} mapped
 * @returns {boolean}
 */
export function isTransientGeminiError(err, mapped) {
  if (
    !mapped ||
    mapped.code === "ABORTED" ||
    mapped.code === "TIMEOUT" ||
    mapped.code === "INVALID_API_KEY" ||
    mapped.code === "MISSING_API_KEY" ||
    mapped.code === "MODEL_UNAVAILABLE"
  ) {
    return false;
  }

  const rawStatus = err?.status ?? err?.statusCode;
  const status = Number.isFinite(Number(rawStatus)) ? Number(rawStatus) : 0;
  if (PERMANENT_HTTP_STATUSES.has(status)) {
    return false;
  }

  const rawMsg = String(err?.message || "").toLowerCase();
  if (
    rawMsg.includes("invalid_argument") ||
    rawMsg.includes("failed_precondition") ||
    rawMsg.includes("user location is not supported") ||
    rawMsg.includes("api key not valid") ||
    rawMsg.includes("invalid api key") ||
    rawMsg.includes("api_key_invalid") ||
    rawMsg.includes("permission denied")
  ) {
    return false;
  }

  if (TRANSIENT_HTTP_STATUSES.has(status)) {
    return true;
  }

  const causeCode = String(err?.cause?.code ?? err?.cause?.errno ?? err?.code ?? "").toUpperCase();
  if (TRANSIENT_NETWORK_CODES.has(causeCode) || causeCode.startsWith("UND_ERR_")) {
    return true;
  }

  if (
    rawMsg.includes("unavailable") ||
    rawMsg.includes("overloaded") ||
    rawMsg.includes("resource_exhausted") ||
    rawMsg.includes("resource exhausted") ||
    rawMsg.includes("econnreset") ||
    rawMsg.includes("socket hang up")
  ) {
    return true;
  }

  return false;
}

/**
 * Waits for `delayMs` while respecting an AbortSignal so overall timeout is never exceeded.
 *
 * @param {number} delayMs
 * @param {AbortSignal} [abortSignal]
 * @returns {Promise<void>}
 */
export function waitWithAbortSignal(delayMs, abortSignal) {
  if (abortSignal?.aborted) {
    return Promise.reject(new GeminiClientError("ABORTED", 499));
  }
  if (!delayMs || delayMs <= 0) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new GeminiClientError("ABORTED", 499));
    };

    const timer = setTimeout(() => {
      if (abortSignal) {
        abortSignal.removeEventListener("abort", onAbort);
      }
      resolve();
    }, delayMs);

    if (typeof timer.unref === "function") timer.unref();

    if (abortSignal) {
      abortSignal.addEventListener("abort", onAbort, { once: true });
    }
  });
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
 * @param {number} [params.retryDelayMs] - Delay before single transient retry (default 700ms)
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
  retryDelayMs = DEFAULT_RETRY_DELAY_MS,
}) {
  if (!apiKey) {
    throw new GeminiClientError("MISSING_API_KEY", 503);
  }
  if (!model) {
    throw new GeminiClientError("MODEL_UNAVAILABLE", 503);
  }

  const ai = clientOverride || new GoogleGenAI({ apiKey });
  let hasEmittedText = false;

  for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
    if (abortSignal?.aborted) {
      throw new GeminiClientError("ABORTED", 499);
    }

    let failurePhase = "generateContentStream";
    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction,
          maxOutputTokens,
          temperature: 0.6,
          ...(abortSignal ? { abortSignal } : {}),
        },
      });

      failurePhase = "stream";
      for await (const chunk of stream) {
        if (abortSignal?.aborted) {
          throw new GeminiClientError("ABORTED", 499);
        }
        const text = typeof chunk?.text === "string" ? chunk.text : "";
        if (text) {
          hasEmittedText = true;
          yield text;
        }
      }

      if (attempt > 0) {
        logGeminiDiagnosticError(null, {
          phase: "retry_succeeded",
          model,
          errorCode: "RETRY_SUCCEEDED",
          attempt,
          retryOutcome: "succeeded",
          secretValues: [apiKey],
        });
      }
      return;
    } catch (err) {
      const mapped = mapGeminiProviderError(err);
      const canRetry =
        attempt < MAX_TRANSIENT_RETRIES &&
        !hasEmittedText &&
        !abortSignal?.aborted &&
        isTransientGeminiError(err, mapped);

      logGeminiDiagnosticError(err, {
        phase: failurePhase,
        model,
        errorCode: mapped.code,
        mappedCode: mapped.code,
        mappedStatus: mapped.status,
        attempt,
        ...(attempt > 0 ? { retryOutcome: "failed" } : {}),
        secretValues: [apiKey],
      });

      if (!canRetry) {
        throw mapped;
      }

      logGeminiDiagnosticError(err, {
        phase: "retry_attempt",
        model,
        errorCode: mapped.code,
        mappedCode: mapped.code,
        mappedStatus: mapped.status,
        attempt: attempt + 1,
        retryOutcome: "scheduled",
        secretValues: [apiKey],
      });

      await waitWithAbortSignal(retryDelayMs, abortSignal);
    }
  }
}
