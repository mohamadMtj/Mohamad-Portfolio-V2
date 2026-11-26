import test from "node:test";
import assert from "node:assert/strict";
import { ReadableStream } from "node:stream/web";
import {
  parseAndValidateAdminBody,
  MAX_ADMIN_BODY_BYTES,
  mapAdminServiceError,
} from "../src/modules/admin/admin.guard.js";

/**
 * Creates a mock Web Request with streaming body and headers.
 */
function createMockRequest(payloadString, { contentType = "application/json" } = {}) {
  const encoded = payloadString !== null ? new TextEncoder().encode(payloadString) : null;
  let read = false;

  const stream = encoded !== null
    ? new ReadableStream({
        pull(controller) {
          if (read) {
            controller.close();
            return;
          }
          read = true;
          controller.enqueue(encoded);
        },
      })
    : null;

  return {
    headers: {
      get(header) {
        if (header.toLowerCase() === "content-type") return contentType;
        return null;
      },
    },
    body: stream,
  };
}

test("admin.guard - Valid JSON body parses cleanly and returns ok: true with data", async () => {
  const payload = JSON.stringify({ slug: "web-development", displayOrder: 1 });
  const req = createMockRequest(payload);

  const result = await parseAndValidateAdminBody(req);
  assert.equal(result.ok, true, "Valid request must yield result.ok === true");
  assert.deepEqual(result.data, { slug: "web-development", displayOrder: 1 });
});

test("admin.guard - Regression: non-empty JSON bodies no longer trigger zero-length Uint8Array RangeError", async () => {
  // Previously, passing { maxBytes } to readAndValidateJsonBody caused new Uint8Array({ maxBytes })
  // to evaluate to Uint8Array(0), throwing RangeError on buffer.set and returning "Stream error or client disconnect".
  const payload = JSON.stringify({
    slug: "frontend-engineering",
    displayOrder: 2,
    translations: [
      { languageCode: "fa", name: "مهندسی فرانت‌اند", status: "PUBLISHED" },
      { languageCode: "en", name: "Frontend Engineering", status: "PUBLISHED" },
    ],
  });
  const req = createMockRequest(payload);

  const result = await parseAndValidateAdminBody(req);
  assert.equal(result.ok, true, "Non-empty JSON body must not fail with stream error");
  assert.equal(result.data.slug, "frontend-engineering");
  assert.equal(result.data.translations.length, 2);
});

test("admin.guard - Non-JSON Content-Type returns HTTP 415 UNSUPPORTED_MEDIA_TYPE", async () => {
  const req = createMockRequest("hello world", { contentType: "text/plain" });

  const result = await parseAndValidateAdminBody(req);
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 415);

  const json = await result.response.json();
  assert.equal(json.error, "UNSUPPORTED_MEDIA_TYPE");
});

test("admin.guard - Invalid JSON payload returns HTTP 400 INVALID_JSON", async () => {
  const malformedJson = '{"slug": "test", broken json';
  const req = createMockRequest(malformedJson);

  const result = await parseAndValidateAdminBody(req);
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 400);

  const json = await result.response.json();
  assert.equal(json.error, "INVALID_JSON");
  assert.equal(json.message, "Invalid JSON payload");
});

test("admin.guard - Payload exceeding maxBytes returns HTTP 413 PAYLOAD_TOO_LARGE with Connection: close", async () => {
  const largeObject = { text: "x".repeat(300) };
  const largeJson = JSON.stringify(largeObject);
  // Restrict limit to 100 bytes
  const req = createMockRequest(largeJson);

  const result = await parseAndValidateAdminBody(req, 100);
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 413);
  assert.equal(result.response.headers.get("connection"), "close");

  const json = await result.response.json();
  assert.equal(json.error, "PAYLOAD_TOO_LARGE");
  assert.ok(json.message.includes("100"));
});

test("admin.guard - Missing or empty request body returns HTTP 400 INVALID_JSON", async () => {
  const reqEmpty = createMockRequest("");

  const result = await parseAndValidateAdminBody(reqEmpty);
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 400);

  const json = await result.response.json();
  assert.equal(json.error, "INVALID_JSON");
  assert.equal(json.message, "Request body cannot be empty");
});

test("admin.guard - mapAdminServiceError correctly maps error codes to NextResponses", () => {
  const valError = mapAdminServiceError({
    code: "VALIDATION_ERROR",
    message: "Validation failed",
    fieldErrors: { slug: "SLUG_INVALID_FORMAT" },
  });
  assert.equal(valError.status, 400);

  const conflictError = mapAdminServiceError({
    code: "SLUG_ALREADY_EXISTS",
    message: "Conflict",
  });
  assert.equal(conflictError.status, 409);

  const notFoundError = mapAdminServiceError({
    code: "CATEGORY_NOT_FOUND",
    message: "Not found",
  });
  assert.equal(notFoundError.status, 404);
});
