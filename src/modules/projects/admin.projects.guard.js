import { NextResponse } from "next/server.js";
import { authService } from "../auth/auth.service.js";
import { readAndValidateJsonBody } from "../auth/auth.body.js";
import { resolveClientIp } from "../auth/auth.ip.js";

export const MAX_PROJECT_BODY_BYTES = 64 * 1024; // Strict 64 KB limit for project payloads

/**
 * Returns canonical application origin for CSRF validation.
 *
 * @returns {string}
 */
export function getCanonicalAppOrigin() {
  const appUrl = process.env.APP_URL || "http://localhost:3000";
  try {
    return new URL(appUrl).origin;
  } catch {
    return "http://localhost:3000";
  }
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseValidatedHost(rawHost) {
  if (!rawHost || typeof rawHost !== "string") return null;
  const trimmed = rawHost.trim();
  if (!trimmed || /[\s@/\\?#]/.test(trimmed)) return null;
  try {
    const parsed = new URL(`http://${trimmed}`);
    return parsed.host === trimmed ? parsed.host : null;
  } catch {
    return null;
  }
}

/**
 * Resolves the trusted Codespaces forwarded host matcher from server-side
 * environment variables (`CODESPACE_NAME`, `GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN`, `PORT`).
 * Never derives Codespace identity from client request headers.
 *
 * @returns {RegExp|null}
 */
function getExpectedCodespaceHostRegex() {
  const codespaceName = typeof process.env.CODESPACE_NAME === "string"
    ? process.env.CODESPACE_NAME.trim()
    : "";
  if (!codespaceName) return null;

  const domain =
    (typeof process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN === "string" &&
      process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN.trim()) ||
    "app.github.dev";

  const port = /^\d{1,5}$/.test(String(process.env.PORT || "").trim())
    ? String(process.env.PORT).trim()
    : "3000";

  return new RegExp(
    `^${escapeRegex(codespaceName)}-${escapeRegex(port)}\\.(?:preview\\.)?(?:${escapeRegex(domain)}|githubpreview\\.dev)$`,
    "i"
  );
}

/**
 * Validates whether an incoming request originates from a trusted same-origin context.
 *
 * Security model:
 * - Forwarded headers (`x-forwarded-proto`, `x-forwarded-host`) are NEVER trusted
 *   unless `process.env.TRUST_PROXY === "true"`.
 * - Without `TRUST_PROXY === "true"`, only `APP_URL` and direct `Host` matches are allowed.
 * - With `TRUST_PROXY === "true"`, `x-forwarded-proto` must strictly be "http" or "https"
 *   (multi-value ambiguous headers rejected), and `x-forwarded-host` is accepted ONLY
 *   over HTTPS and ONLY when it matches the server-side `CODESPACE_NAME` identity.
 *   Fabricated or mismatched `*.app.github.dev` hostnames are always rejected.
 *
 * @param {Request} request
 * @returns {boolean}
 */
export function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin);
    if (
      (parsedOrigin.protocol !== "http:" && parsedOrigin.protocol !== "https:") ||
      parsedOrigin.origin !== origin
    ) {
      return false;
    }
  } catch {
    return false;
  }

  const canonicalOrigin = getCanonicalAppOrigin();
  if (parsedOrigin.origin === canonicalOrigin) return true;

  const trustProxy = process.env.TRUST_PROXY === "true";
  const validHost = parseValidatedHost(request.headers.get("host"));

  if (!trustProxy) {
    if (!validHost) return false;
    return (
      parsedOrigin.origin === `http://${validHost}` ||
      parsedOrigin.origin === `https://${validHost}`
    );
  }

  const rawProtoHeader = request.headers.get("x-forwarded-proto");
  let forwardedProto = null;
  if (rawProtoHeader !== null) {
    if (rawProtoHeader.includes(",")) {
      return false;
    }
    const normalizedProto = rawProtoHeader.trim().toLowerCase();
    if (normalizedProto !== "http" && normalizedProto !== "https") {
      return false;
    }
    forwardedProto = normalizedProto;
  }

  if (validHost) {
    if (forwardedProto) {
      if (parsedOrigin.origin === `${forwardedProto}://${validHost}`) {
        return true;
      }
    } else if (
      parsedOrigin.origin === `http://${validHost}` ||
      parsedOrigin.origin === `https://${validHost}`
    ) {
      return true;
    }
  }

  // In Codespaces behind a trusted HTTPS port-forwarding proxy, validate forwarded host
  // strictly against server-side CODESPACE_NAME (never trust arbitrary *.app.github.dev).
  if (forwardedProto === "https") {
    const expectedCodespaceRegex = getExpectedCodespaceHostRegex();
    const forwardedHost = parseValidatedHost(request.headers.get("x-forwarded-host"));
    if (
      expectedCodespaceRegex &&
      forwardedHost &&
      expectedCodespaceRegex.test(forwardedHost) &&
      parsedOrigin.origin === `https://${forwardedHost}`
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Extracts session_id token from request cookies.
 * Supports NextRequest (.cookies.get) and standard Web API Request (cookie header).
 *
 * @param {Request} request
 * @returns {string|null}
 */
export function extractSessionToken(request) {
  if (request.cookies?.get) {
    return request.cookies.get("session_id")?.value || null;
  }

  const cookieHeader = request.headers?.get("cookie");
  if (!cookieHeader) return null;

  const match = cookieHeader.match(/(?:^|;\s*)session_id=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Authenticates an incoming request using the session_id cookie.
 * Validates session unexpired state and active admin account.
 *
 * @param {Request} request
 * @returns {Promise<{ok: true, admin: Object, session: Object}|{ok: false, response: NextResponse}>}
 */
export async function authenticateAdminRequest(request) {
  const sessionToken = extractSessionToken(request);
  if (!sessionToken || typeof sessionToken !== "string" || !sessionToken.trim()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "UNAUTHORIZED", message: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const auth = await authService.validateSession(sessionToken);
  if (!auth || !auth.admin || !auth.admin.isActive) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "UNAUTHORIZED", message: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true,
    admin: auth.admin,
    session: auth.session,
  };
}

/**
 * Enforces same-origin validation on mutating requests (POST, PUT, DELETE).
 *
 * @param {Request} request
 * @returns {{ok: true}|{ok: false, response: NextResponse}}
 */
export function enforceSameOrigin(request) {
  if (!isSameOriginRequest(request)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "FORBIDDEN", message: "Cross-origin request rejected" },
        { status: 403 }
      ),
    };
  }
  return { ok: true };
}

/**
 * Bounded JSON body parser and validator for Project mutations (POST, PUT).
 * Enforces application/json Content-Type, Content-Length pre-check,
 * streaming bounded reading up to 64 KB, and fatal UTF-8 parsing.
 *
 * @param {Request} request
 * @param {number} [maxBytes=MAX_PROJECT_BODY_BYTES]
 * @returns {Promise<{ok: true, data: Object}|{ok: false, response: NextResponse}>}
 */
export async function parseAndValidateProjectBody(request, maxBytes = MAX_PROJECT_BODY_BYTES) {
  // 1. Content-Type Header Guard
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

  // 2. Content-Length Fast Pre-Check
  const clHeader = request.headers.get("content-length");
  if (clHeader !== null) {
    if (!/^\d+$/.test(clHeader)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_BODY", message: "Invalid Content-Length header" },
          { status: 400 }
        ),
      };
    }
    const declaredLen = parseInt(clHeader, 10);
    if (!Number.isSafeInteger(declaredLen) || declaredLen < 0) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_BODY", message: "Invalid Content-Length header" },
          { status: 400 }
        ),
      };
    }
    if (declaredLen > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "PAYLOAD_TOO_LARGE", message: "Payload Too Large" },
          { status: 413, headers: { Connection: "close" } }
        ),
      };
    }
  }

  // 3. Streaming Bounded Body Ingestion
  const bodyResult = await readAndValidateJsonBody(request, maxBytes, 5000);
  if (!bodyResult.ok) {
    let errorCode = "INVALID_JSON";
    if (bodyResult.status === 413) errorCode = "PAYLOAD_TOO_LARGE";
    else if (bodyResult.status === 408) errorCode = "REQUEST_TIMEOUT";
    else if (bodyResult.error === "Missing request body" || bodyResult.error === "Request body cannot be empty") {
      errorCode = "MISSING_BODY";
    } else if (bodyResult.error === "Invalid JSON object") {
      errorCode = "INVALID_BODY";
    }

    return {
      ok: false,
      response: NextResponse.json(
        { error: errorCode, message: bodyResult.error },
        { status: bodyResult.status, headers: bodyResult.headers }
      ),
    };
  }

  return { ok: true, data: bodyResult.data };
}

/**
 * Validates and sanitizes query parameters for GET /api/admin/projects.
 *
 * @param {URLSearchParams} searchParams
 * @returns {{ok: true, data: Object}|{ok: false, response: NextResponse}}
 */
export function parseAndValidateProjectQueryParams(searchParams) {
  const result = {
    page: 1,
    limit: 10,
    search: undefined,
    categoryId: undefined,
    isFeatured: undefined,
    status: undefined,
    locale: undefined,
    sortBy: "displayOrder",
    sortOrder: "asc",
  };

  if (searchParams.has("page")) {
    const rawPage = searchParams.get("page");
    if (!/^\d+$/.test(rawPage)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "page must be a positive integer" },
          { status: 400 }
        ),
      };
    }
    const page = parseInt(rawPage, 10);
    if (page < 1 || !Number.isSafeInteger(page)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "page must be a positive integer" },
          { status: 400 }
        ),
      };
    }
    result.page = page;
  }

  if (searchParams.has("limit")) {
    const rawLimit = searchParams.get("limit");
    if (!/^\d+$/.test(rawLimit)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "limit must be a positive integer" },
          { status: 400 }
        ),
      };
    }
    const limit = parseInt(rawLimit, 10);
    if (limit < 1 || limit > 50 || !Number.isSafeInteger(limit)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "limit must be between 1 and 50" },
          { status: 400 }
        ),
      };
    }
    result.limit = limit;
  }

  if (searchParams.has("search")) {
    const rawSearch = searchParams.get("search");
    const trimmed = rawSearch.trim();
    if (trimmed.length > 100) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "search query cannot exceed 100 characters" },
          { status: 400 }
        ),
      };
    }
    result.search = trimmed || undefined;
  }

  if (searchParams.has("categoryId")) {
    const cat = searchParams.get("categoryId")?.trim();
    result.categoryId = cat || undefined;
  }

  if (searchParams.has("isFeatured")) {
    const rawFeatured = searchParams.get("isFeatured");
    if (rawFeatured === "true") {
      result.isFeatured = true;
    } else if (rawFeatured === "false") {
      result.isFeatured = false;
    } else {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "isFeatured must be 'true' or 'false'" },
          { status: 400 }
        ),
      };
    }
  }

  if (searchParams.has("status")) {
    const rawStatus = searchParams.get("status");
    if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(rawStatus)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "status must be DRAFT, PUBLISHED, or ARCHIVED" },
          { status: 400 }
        ),
      };
    }
    result.status = rawStatus;
  }

  if (searchParams.has("locale")) {
    const rawLocale = searchParams.get("locale");
    if (!["fa", "en"].includes(rawLocale)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "locale must be 'fa' or 'en'" },
          { status: 400 }
        ),
      };
    }
    result.locale = rawLocale;
  }

  if (searchParams.has("sortBy")) {
    const rawSortBy = searchParams.get("sortBy");
    if (!["displayOrder", "createdAt", "updatedAt"].includes(rawSortBy)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "sortBy must be displayOrder, createdAt, or updatedAt" },
          { status: 400 }
        ),
      };
    }
    result.sortBy = rawSortBy;
  }

  if (searchParams.has("sortOrder")) {
    const rawSortOrder = searchParams.get("sortOrder");
    if (!["asc", "desc"].includes(rawSortOrder)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "INVALID_QUERY", message: "sortOrder must be 'asc' or 'desc'" },
          { status: 400 }
        ),
      };
    }
    result.sortOrder = rawSortOrder;
  }

  return { ok: true, data: result };
}

/**
 * Maps domain service failure codes to standardized HTTP responses.
 *
 * @param {Object} serviceResult
 * @returns {NextResponse}
 */
export function mapServiceErrorToResponse(serviceResult) {
  switch (serviceResult.code) {
    case "VALIDATION_ERROR":
      return NextResponse.json(
        { error: "VALIDATION_ERROR", fieldErrors: serviceResult.fieldErrors || {} },
        { status: 400 }
      );
    case "INVALID_ID":
      return NextResponse.json(
        { error: "INVALID_ID", message: serviceResult.message || "Invalid project ID" },
        { status: 400 }
      );
    case "UNAUTHORIZED":
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "Authentication required" },
        { status: 401 }
      );
    case "PROJECT_NOT_FOUND":
      return NextResponse.json(
        { error: "NOT_FOUND", message: serviceResult.message || "Project not found" },
        { status: 404 }
      );
    case "SLUG_ALREADY_EXISTS":
      return NextResponse.json(
        { error: "SLUG_ALREADY_EXISTS", message: serviceResult.message || "Project slug already exists" },
        { status: 409 }
      );
    case "INTERNAL_ERROR":
    default:
      return NextResponse.json(
        { error: "INTERNAL_ERROR", message: "Service temporarily unavailable" },
        { status: 500 }
      );
  }
}

export { resolveClientIp };
