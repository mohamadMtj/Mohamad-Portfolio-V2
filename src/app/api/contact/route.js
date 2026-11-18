import { NextResponse } from "next/server";
import { submitContactMessage } from "@/modules/contact/contact.service";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 20 * 1024; // Strict 20 KB limit

/**
 * Validates whether the incoming request is strictly same-origin.
 *
 * @param {Request} request
 * @returns {boolean}
 */
function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const host = request.headers.get("host");
  if (!host) return false;

  const proto = request.headers.get("x-forwarded-proto") || "http";

  const expected1 = `${proto}://${host}`;
  const expected2 = `http://${host}`;
  const expected3 = `https://${host}`;

  return origin === expected1 || origin === expected2 || origin === expected3;
}

/**
 * Reads request stream up to MAX_BODY_BYTES.
 * Returns raw string body or null if limit exceeded.
 *
 * @param {Request} request
 * @returns {Promise<{rawBody: string|null, isOversized: boolean}>}
 */
async function readBoundedStream(request) {
  if (!request.body) {
    return { rawBody: "", isOversized: false };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.length;
      if (totalBytes > MAX_BODY_BYTES) {
        return { rawBody: null, isOversized: true };
      }

      chunks.push(value);
    }

    const rawBody = Buffer.concat(chunks).toString("utf-8");
    return { rawBody, isOversized: false };
  } catch {
    return { rawBody: null, isOversized: false };
  }
}

/**
 * Public Contact Message Ingestion Endpoint (POST Only).
 */
export async function POST(request) {
  // 1. Same-Origin Guard
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  // 2. Content-Type Guard
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json(
      { error: "UNSUPPORTED_MEDIA_TYPE" },
      { status: 415 }
    );
  }

  // 3. Strict 20 KB Body Stream Guard
  const { rawBody, isOversized } = await readBoundedStream(request);
  if (isOversized) {
    return NextResponse.json(
      { error: "PAYLOAD_TOO_LARGE" },
      { status: 413 }
    );
  }

  if (rawBody === null) {
    return NextResponse.json(
      { error: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  // 4. Safe JSON Parsing
  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON" },
      { status: 400 }
    );
  }

  // 5. Extract Client Metadata
  const userAgent = request.headers.get("user-agent") || null;
  const ipAddress =
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    null;

  // 6. Submit via Contact Service
  const result = await submitContactMessage(payload, {
    ipAddress,
    userAgent,
  });

  if (result.success) {
    return NextResponse.json({ success: true }, { status: 201 });
  }

  if (result.error === "RATE_LIMITED" || result.error === "DUPLICATE_SUBMISSION") {
    const headers = {};
    if (result.retryAfter) {
      headers["Retry-After"] = String(result.retryAfter);
    }
    return NextResponse.json(
      { error: result.error },
      { status: 429, headers }
    );
  }

  if (result.error === "VALIDATION_ERROR") {
    return NextResponse.json(
      { error: result.error, fieldErrors: result.fieldErrors },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { error: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
