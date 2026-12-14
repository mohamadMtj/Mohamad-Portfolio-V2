import { DEEPSEEK_BASE_URL, DEFAULT_DEEPSEEK_MODEL } from "./ai.config.js";
import {
  GeminiClientError,
  DEFAULT_RETRY_DELAY_MS,
  isTransientGeminiError,
  logGeminiDiagnosticError,
  waitWithAbortSignal,
} from "./ai.gemini.js";

/**
 * Isolated DeepSeek Chat Completions API client (Server Only).
 * - Uses DeepSeek OpenAI-compatible SSE endpoint (`https://api.deepseek.com/chat/completions`).
 * - Reads API key exclusively from server-side config (`DEEPSEEK_API_KEY`).
 * - Never exposes credentials, headers, or user payloads in diagnostics or errors.
 * - Retries transient failures at most once before any text is emitted.
 */

const MAX_TRANSIENT_RETRIES = 1;

/**
 * Maps DeepSeek HTTP / network / stream errors into shared provider error codes.
 *
 * @param {any} err
 * @returns {GeminiClientError}
 */
export function mapDeepSeekProviderError(err) {
  if (err instanceof GeminiClientError) return err;

  const status = Number(err?.status ?? err?.statusCode ?? 0);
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
    rawMsg.includes("authentication fails") ||
    rawMsg.includes("invalid api key") ||
    rawMsg.includes("unauthorized")
  ) {
    return new GeminiClientError("INVALID_API_KEY", 503);
  }
  if (
    status === 402 ||
    status === 429 ||
    rawMsg.includes("insufficient balance") ||
    rawMsg.includes("rate limit") ||
    rawMsg.includes("too many requests") ||
    rawMsg.includes("quota")
  ) {
    return new GeminiClientError("QUOTA_EXHAUSTED", 429);
  }
  if (status === 404 || (rawMsg.includes("model") && rawMsg.includes("not found"))) {
    return new GeminiClientError("MODEL_UNAVAILABLE", 503);
  }
  if (status >= 500 || rawMsg.includes("overloaded") || rawMsg.includes("unavailable")) {
    return new GeminiClientError("PROVIDER_OUTAGE", 503);
  }

  return new GeminiClientError("PROVIDER_OUTAGE", 502);
}

/**
 * Converts normalized internal history/prompt contents into DeepSeek OpenAI-style messages.
 *
 * @param {string} systemInstruction
 * @param {Array<{role: string, parts?: Array<{text: string}>, content?: string}>} contents
 * @returns {Array<{role: "system"|"user"|"assistant", content: string}>}
 */
export function buildDeepSeekMessages(systemInstruction, contents) {
  const messages = [];
  if (typeof systemInstruction === "string" && systemInstruction.trim()) {
    messages.push({ role: "system", content: systemInstruction });
  }

  for (const item of contents || []) {
    const role = item?.role === "model" || item?.role === "assistant" ? "assistant" : "user";
    const text =
      typeof item?.content === "string"
        ? item.content
        : Array.isArray(item?.parts)
          ? item.parts.map((p) => (typeof p?.text === "string" ? p.text : "")).join("")
          : "";
    if (text) {
      messages.push({ role, content: text });
    }
  }

  return messages;
}

/**
 * Parses a single DeepSeek SSE `data:` line and extracts text delta or throws on inline stream error.
 *
 * @param {string} rawLine
 * @returns {{ done: boolean, text: string }}
 */
function parseDeepSeekSseLine(rawLine) {
  const line = String(rawLine || "").trim();
  if (!line || line.startsWith(":") || !line.startsWith("data:")) {
    return { done: false, text: "" };
  }

  const payload = line.slice(5).trim();
  if (!payload) {
    return { done: false, text: "" };
  }
  if (payload === "[DONE]") {
    return { done: true, text: "" };
  }

  let parsed;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { done: false, text: "" };
  }

  if (parsed?.error) {
    const errObj = new Error(
      typeof parsed.error.message === "string"
        ? parsed.error.message
        : JSON.stringify(parsed.error)
    );
    if (typeof parsed.error.code === "number" || Number.isFinite(Number(parsed.error.code))) {
      errObj.status = Number(parsed.error.code);
    }
    throw errObj;
  }

  const delta = parsed?.choices?.[0]?.delta?.content;
  return {
    done: false,
    text: typeof delta === "string" ? delta : "",
  };
}

/**
 * Streams text chunks from DeepSeek Chat Completions API.
 *
 * @param {Object} params
 * @param {string} params.apiKey
 * @param {string} [params.model]
 * @param {string} [params.baseUrl]
 * @param {string} params.systemInstruction
 * @param {Array} params.contents
 * @param {number} params.maxOutputTokens
 * @param {AbortSignal} [params.abortSignal]
 * @param {typeof fetch} [params.fetchImpl] - Optional fetch override for tests
 * @param {number} [params.retryDelayMs] - Delay before single transient retry
 * @returns {AsyncGenerator<string, void, unknown>}
 */
export async function* streamDeepSeekResponse({
  apiKey,
  model = DEFAULT_DEEPSEEK_MODEL,
  baseUrl = DEEPSEEK_BASE_URL,
  systemInstruction,
  contents,
  maxOutputTokens,
  abortSignal,
  fetchImpl = globalThis.fetch,
  retryDelayMs = DEFAULT_RETRY_DELAY_MS,
}) {
  if (!apiKey) {
    throw new GeminiClientError("MISSING_API_KEY", 503);
  }
  if (!model) {
    throw new GeminiClientError("MODEL_UNAVAILABLE", 503);
  }
  if (typeof fetchImpl !== "function") {
    throw new GeminiClientError("PROVIDER_OUTAGE", 503);
  }

  const normalizedBase = String(baseUrl || DEEPSEEK_BASE_URL).replace(/\/+$/, "");
  const endpointUrl = `${normalizedBase}/chat/completions`;
  const messages = buildDeepSeekMessages(systemInstruction, contents);
  let hasEmittedText = false;

  for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
    if (abortSignal?.aborted) {
      throw new GeminiClientError("ABORTED", 499);
    }

    let failurePhase = "deepseekRequest";
    let reader = null;
    try {
      const response = await fetchImpl(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: maxOutputTokens,
          temperature: 0.6,
          stream: true,
        }),
        ...(abortSignal ? { signal: abortSignal } : {}),
      });

      if (!response.ok) {
        let errorText = "";
        try {
          errorText = await response.text();
        } catch {
          errorText = response.statusText || `HTTP ${response.status}`;
        }
        const httpErr = new Error(errorText || `DeepSeek HTTP ${response.status}`);
        httpErr.name = "DeepSeekApiError";
        httpErr.status = response.status;
        throw httpErr;
      }

      if (!response.body || typeof response.body.getReader !== "function") {
        const streamMissingErr = new Error("DeepSeek response stream body is unavailable");
        streamMissingErr.status = 502;
        throw streamMissingErr;
      }

      failurePhase = "deepseekStream";
      reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        if (abortSignal?.aborted) {
          throw new GeminiClientError("ABORTED", 499);
        }

        const { done, value } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const parsed = parseDeepSeekSseLine(line);
          if (parsed.text) {
            hasEmittedText = true;
            yield parsed.text;
          }
          if (parsed.done) {
            if (attempt > 0) {
              logGeminiDiagnosticError(null, {
                provider: "deepseek",
                phase: "retry_succeeded",
                model,
                errorCode: "RETRY_SUCCEEDED",
                attempt,
                retryOutcome: "succeeded",
                secretValues: [apiKey],
              });
            }
            return;
          }
        }
      }

      if (buffer.trim()) {
        const trailing = parseDeepSeekSseLine(buffer);
        if (trailing.text) {
          hasEmittedText = true;
          yield trailing.text;
        }
      }

      if (attempt > 0) {
        logGeminiDiagnosticError(null, {
          provider: "deepseek",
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
      const mapped = mapDeepSeekProviderError(err);
      const canRetry =
        attempt < MAX_TRANSIENT_RETRIES &&
        !hasEmittedText &&
        !abortSignal?.aborted &&
        isTransientGeminiError(err, mapped);

      logGeminiDiagnosticError(err, {
        provider: "deepseek",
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
        provider: "deepseek",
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
    } finally {
      if (reader && typeof reader.cancel === "function") {
        try {
          await reader.cancel();
        } catch {
          // Ignore cleanup errors on already-closed reader
        }
      }
    }
  }
}
