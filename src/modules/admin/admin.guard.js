import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  resolveClientIp,
  extractSessionToken,
  isSameOriginRequest,
  getCanonicalAppOrigin,
} from "../projects/admin.projects.guard.js";
import { readAndValidateJsonBody } from "../auth/auth.body.js";

export const MAX_ADMIN_BODY_BYTES = 64 * 1024; // 64 KB

/**
 * Parses and validates an incoming JSON request body for Admin CMS endpoints.
 * Enforces JSON Content-Type and strict byte limit.
 *
 * @param {Request} request
 * @param {number} [maxBytes=MAX_ADMIN_BODY_BYTES]
 * @returns {Promise<{ok: true, data: Object}|{ok: false, response: NextResponse}>}
 */
export async function parseAndValidateAdminBody(request, maxBytes = MAX_ADMIN_BODY_BYTES) {
  const contentType = request.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "UNSUPPORTED_MEDIA_TYPE", message: "Content-Type must be application/json" },
        { status: 415 }
      ),
    };
  }

  const parseResult = await readAndValidateJsonBody(request, maxBytes);
  if (!parseResult.ok) {
    if (parseResult.status === 413) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "PAYLOAD_TOO_LARGE", message: `Payload exceeds limit of ${maxBytes} bytes` },
          { status: 413, headers: { Connection: "close" } }
        ),
      };
    }
    return {
      ok: false,
      response: NextResponse.json(
        { error: "INVALID_JSON", message: parseResult.error || "Malformed JSON payload" },
        { status: 400 }
      ),
    };
  }

  return { ok: true, data: parseResult.data };
}

/**
 * Standardized mapping of service layer error codes to HTTP NextResponses.
 *
 * @param {Object} serviceResult - Result object from a service method
 * @returns {NextResponse}
 */
export function mapAdminServiceError(serviceResult) {
  const code = serviceResult.code || "INTERNAL_ERROR";
  const message = serviceResult.message || "An unexpected error occurred";

  switch (code) {
    case "UNAUTHORIZED":
      return NextResponse.json({ error: code, message }, { status: 401 });
    case "FORBIDDEN":
      return NextResponse.json({ error: code, message }, { status: 403 });
    case "NOT_FOUND":
    case "CATEGORY_NOT_FOUND":
    case "TECHNOLOGY_NOT_FOUND":
    case "SKILL_NOT_FOUND":
    case "EXPERIENCE_NOT_FOUND":
    case "EDUCATION_NOT_FOUND":
    case "MESSAGE_NOT_FOUND":
    case "MEDIA_NOT_FOUND":
      return NextResponse.json({ error: code, message }, { status: 404 });
    case "CONFLICT":
    case "SLUG_ALREADY_EXISTS":
    case "NAME_ALREADY_EXISTS":
    case "CATEGORY_IN_USE":
    case "TECHNOLOGY_IN_USE":
    case "MEDIA_IN_USE":
      return NextResponse.json(
        { error: code, message, details: serviceResult.details },
        { status: 409 }
      );
    case "VALIDATION_ERROR":
      return NextResponse.json(
        { error: code, message: message || "Validation failed", fieldErrors: serviceResult.fieldErrors },
        { status: 400 }
      );
    case "INVALID_ID":
      return NextResponse.json({ error: code, message: "Invalid ID provided" }, { status: 400 });
    default:
      return NextResponse.json({ error: "INTERNAL_ERROR", message: "Internal server error" }, { status: 500 });
  }
}

export {
  authenticateAdminRequest,
  enforceSameOrigin,
  resolveClientIp,
  extractSessionToken,
  isSameOriginRequest,
  getCanonicalAppOrigin,
};
