import { NextResponse } from "next/server.js";
import { readAndValidateJsonBody } from "../../../../modules/auth/auth.body.js";
import { resolveClientIp, IP_SENTINEL_UNKNOWN } from "../../../../modules/auth/auth.ip.js";
import { getAiConfig } from "../../../../modules/ai/ai.config.js";
import { acquireAiRateLimitSlot } from "../../../../modules/ai/ai.rateLimit.js";
import {
  validateChatRequest,
  prepareAiChatStream,
  detectResponseLanguage,
  getLocalizedAiErrorMessage,
} from "../../../../modules/ai/ai.service.js";
import {
  GeminiClientError,
  logGeminiDiagnosticError,
} from "../../../../modules/ai/ai.gemini.js";

export const runtime = "nodejs";

const MAX_AI_BODY_BYTES = 32 * 1024; // 32 KB ceiling

const SECURITY_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "X-Content-Type-Options": "nosniff",
};

function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const host = request.headers.get("host");
  if (!host) return false;

  const proto = request.headers.get("x-forwarded-proto") || "http";
  return (
    origin === `${proto}://${host}` ||
    origin === `http://${host}` ||
    origin === `https://${host}`
  );
}

/**
 * Public AI Portfolio Assistant Streaming Endpoint (POST Only).
 * Session-only stateless requests powered by active server AI provider (DeepSeek default, Gemini supported).
 */
export async function POST(request) {
  // 1. Same-Origin Guard
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "FORBIDDEN" },
      { status: 403, headers: SECURITY_HEADERS }
    );
  }

  // 2. Content-Type Guard
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "UNSUPPORTED_MEDIA_TYPE" },
      { status: 415, headers: SECURITY_HEADERS }
    );
  }

  // 3. Bounded JSON Body Ingestion
  const bodyResult = await readAndValidateJsonBody(request, MAX_AI_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error || "BAD_REQUEST" },
      {
        status: bodyResult.status || 400,
        headers: { ...SECURITY_HEADERS, ...(bodyResult.headers || {}) },
      }
    );
  }

  // 4. Request Schema & Bounds Validation
  const config = getAiConfig();
  const validation = validateChatRequest(bodyResult.data, config);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.code, message: validation.message },
      { status: validation.status, headers: SECURITY_HEADERS }
    );
  }

  const { message, history, locale, sessionId } = validation.data;
  const responseLanguage = detectResponseLanguage(message, locale);

  // 5. Conservative Rate Limit & Concurrency Guard (Before Gemini Call)
  const ipKey = resolveClientIp(request) || IP_SENTINEL_UNKNOWN;
  const rateSlot = acquireAiRateLimitSlot({ ipKey, sessionKey: sessionId });
  if (!rateSlot.allowed) {
    return NextResponse.json(
      {
        error: rateSlot.reason,
        message: getLocalizedAiErrorMessage(rateSlot.reason, responseLanguage),
      },
      {
        status: 429,
        headers: {
          ...SECURITY_HEADERS,
          "Retry-After": String(rateSlot.retryAfter || 5),
        },
      }
    );
  }

  // 6. Timeout & Client-Disconnect Abort Controller
  const controller = new AbortController();
  let timedOut = false;

  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, config.timeoutMs);
  if (typeof timeoutHandle.unref === "function") timeoutHandle.unref();

  const onClientAbort = () => controller.abort();
  if (request.signal) {
    if (request.signal.aborted) {
      clearTimeout(timeoutHandle);
      rateSlot.release();
      return new NextResponse(null, { status: 499, headers: SECURITY_HEADERS });
    }
    request.signal.addEventListener("abort", onClientAbort, { once: true });
  }

  let prepared;
  try {
    prepared = await prepareAiChatStream({
      message,
      history,
      locale,
      abortSignal: controller.signal,
      config,
    });
  } catch (err) {
    clearTimeout(timeoutHandle);
    if (request.signal) request.signal.removeEventListener("abort", onClientAbort);
    rateSlot.release();

    const mapped =
      err instanceof GeminiClientError
        ? err
        : new GeminiClientError("PROVIDER_OUTAGE", 503);
    const finalCode = timedOut ? "TIMEOUT" : mapped.code;
    const status = timedOut ? 504 : mapped.status;

    if (timedOut || (!(err instanceof GeminiClientError) && !request.signal?.aborted)) {
      logGeminiDiagnosticError(err, {
        provider: config.provider,
        phase: timedOut ? "route_prepare_timeout" : "route_prepare",
        model: config.model,
        errorCode: finalCode,
        mappedCode: finalCode,
        mappedStatus: status,
        timedOut: Boolean(timedOut),
        secretValues: config.apiKey ? [config.apiKey] : [],
      });
    }

    return NextResponse.json(
      {
        error: finalCode,
        message: getLocalizedAiErrorMessage(finalCode, responseLanguage),
      },
      { status, headers: SECURITY_HEADERS }
    );
  }

  // 7. Stream NDJSON Response
  const encoder = new TextEncoder();
  let streamFinished = false;
  let emittedText = false;
  const stream = new ReadableStream({
    async start(streamController) {
      const sendEvent = (obj) => {
        streamController.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
      };

      try {
        sendEvent({
          type: "meta",
          classification: prepared.classification,
          language: prepared.language,
        });

        for await (const chunkText of prepared.stream) {
          if (controller.signal.aborted) break;
          emittedText = true;
          sendEvent({ type: "delta", text: chunkText });
        }

        if (!controller.signal.aborted && !emittedText) {
          logGeminiDiagnosticError(new GeminiClientError("EMPTY_RESPONSE", 502), {
            provider: config.provider,
            phase: "route_empty_response",
            model: config.model,
            errorCode: "EMPTY_RESPONSE",
            mappedCode: "EMPTY_RESPONSE",
            mappedStatus: 502,
            timedOut: false,
            secretValues: config.apiKey ? [config.apiKey] : [],
          });
          sendEvent({
            type: "error",
            code: "EMPTY_RESPONSE",
            message: getLocalizedAiErrorMessage("EMPTY_RESPONSE", prepared.language),
          });
        } else if (!controller.signal.aborted) {
          sendEvent({ type: "done" });
        } else if (timedOut) {
          logGeminiDiagnosticError(new GeminiClientError("TIMEOUT", 504), {
            provider: config.provider,
            phase: "route_stream_timeout",
            model: config.model,
            errorCode: "TIMEOUT",
            mappedCode: "TIMEOUT",
            mappedStatus: 504,
            timedOut: true,
            secretValues: config.apiKey ? [config.apiKey] : [],
          });
          sendEvent({
            type: "error",
            code: "TIMEOUT",
            message: getLocalizedAiErrorMessage("TIMEOUT", prepared.language),
          });
        }
        streamFinished = true;
      } catch (err) {
        streamFinished = true;
        const code = timedOut
          ? "TIMEOUT"
          : err instanceof GeminiClientError
            ? err.code
            : "PROVIDER_OUTAGE";
        const mappedStatus = timedOut
          ? 504
          : err instanceof GeminiClientError
            ? err.status
            : 503;

        if (timedOut || !(err instanceof GeminiClientError) || err.code === "ABORTED") {
          logGeminiDiagnosticError(err, {
            provider: config.provider,
            phase: timedOut ? "route_stream_timeout" : "route_stream",
            model: config.model,
            errorCode: code,
            mappedCode: code,
            mappedStatus,
            timedOut: Boolean(timedOut),
            secretValues: config.apiKey ? [config.apiKey] : [],
          });
        }

        if (!request.signal?.aborted) {
          sendEvent({
            type: "error",
            code,
            message: getLocalizedAiErrorMessage(code, prepared.language),
          });
        }
      } finally {
        streamFinished = true;
        clearTimeout(timeoutHandle);
        if (request.signal) request.signal.removeEventListener("abort", onClientAbort);
        rateSlot.release();
        try {
          streamController.close();
        } catch {
          // Stream already closed
        }
      }
    },
    cancel() {
      if (!streamFinished) {
        logGeminiDiagnosticError(
          new GeminiClientError(timedOut ? "TIMEOUT" : "STREAM_CANCELLED", timedOut ? 504 : 499),
          {
            provider: config.provider,
            phase: "route_stream_cancel",
            model: config.model,
            errorCode: timedOut ? "TIMEOUT" : "STREAM_CANCELLED",
            mappedCode: timedOut ? "TIMEOUT" : "STREAM_CANCELLED",
            mappedStatus: timedOut ? 504 : 499,
            timedOut: Boolean(timedOut),
            secretValues: config.apiKey ? [config.apiKey] : [],
          }
        );
      }
      controller.abort();
      clearTimeout(timeoutHandle);
      if (request.signal) request.signal.removeEventListener("abort", onClientAbort);
      rateSlot.release();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      ...SECURITY_HEADERS,
      "Content-Type": "application/x-ndjson; charset=utf-8",
    },
  });
}
