import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export const MAX_UPLOAD_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_MULTIPART_BODY_BYTES = MAX_UPLOAD_IMAGE_BYTES + 256 * 1024; // 10 MB + multipart boundary/metadata headroom
export const MULTIPART_READ_TIMEOUT_MS = 30000;

export const SUPPORTED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export const UPLOAD_EXTENSION_MIME_MAP = Object.freeze({
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
});

export const SAFE_UPLOAD_FILENAME_REGEX = /^[0-9]+-[a-f0-9]{16}\.(jpg|png|webp|gif)$/;

/**
 * Returns the canonical upload storage directory for project cover images.
 * Kept inside public/uploads/projects for URL/asset compatibility while served
 * dynamically by App Router for runtime-uploaded files.
 *
 * @returns {string}
 */
export function getProjectUploadsDir() {
  return path.resolve(process.cwd(), "public", "uploads", "projects");
}

/**
 * Maps a validated upload filename to its strict image MIME type.
 *
 * @param {string|null|undefined} fileName
 * @returns {string|null}
 */
export function getUploadMimeTypeForFilename(fileName) {
  if (typeof fileName !== "string") return null;
  const match = SAFE_UPLOAD_FILENAME_REGEX.exec(fileName);
  if (!match) return null;
  return UPLOAD_EXTENSION_MIME_MAP[match[1]] || null;
}

/**
 * Inspects actual file header bytes (magic numbers) to determine the real image format.
 * Does NOT trust browser-provided MIME types or file extensions.
 *
 * @param {Buffer|Uint8Array} input
 * @returns {{mimeType: string, extension: string}|null}
 */
export function detectImageFormat(input) {
  if (!input || input.length < 12) return null;
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mimeType: "image/png", extension: "png" };
  }

  // WebP: RIFF....WEBP
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mimeType: "image/webp", extension: "webp" };
  }

  // GIF: GIF87a or GIF89a
  const header6 = buf.toString("ascii", 0, 6);
  if (header6 === "GIF87a" || header6 === "GIF89a") {
    return { mimeType: "image/gif", extension: "gif" };
  }

  return null;
}

/**
 * Normalizes a browser-supplied MIME type for comparison.
 *
 * @param {string|null|undefined} rawMime
 * @returns {string}
 */
export function normalizeDeclaredMimeType(rawMime) {
  const mime = String(rawMime || "").trim().toLowerCase();
  if (mime === "image/jpg") return "image/jpeg";
  return mime;
}

/**
 * Extracts a safe display name from an arbitrary client filename,
 * stripping directory segments and control characters.
 * Never used as the stored filesystem path.
 *
 * @param {string|null|undefined} rawName
 * @param {string} fallbackExt
 * @returns {string}
 */
export function sanitizeOriginalFilename(rawName, fallbackExt = "jpg") {
  const str = String(rawName || "").trim();
  const base = path.win32.basename(path.posix.basename(str));
  const cleaned = base.replace(/[\r\n\0<>:"/\\|?*]+/g, "_").slice(0, 180).trim();
  return cleaned || `upload.${fallbackExt}`;
}

/**
 * Generates an unpredictable, path-traversal-proof filename.
 *
 * @param {"jpg"|"png"|"webp"|"gif"} extension
 * @returns {string}
 */
export function generateSafeUploadFilename(extension) {
  const allowedExt = ["jpg", "png", "webp", "gif"].includes(extension) ? extension : "jpg";
  return `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${allowedExt}`;
}

/**
 * Resolves and verifies that a target write path stays strictly inside `baseDir`.
 *
 * @param {string} fileName
 * @param {string} baseDir
 * @returns {string}
 */
export function resolveSafeUploadTarget(fileName, baseDir) {
  if (!SAFE_UPLOAD_FILENAME_REGEX.test(fileName)) {
    throw new Error("INVALID_GENERATED_FILENAME");
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, fileName);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error("PATH_TRAVERSAL_BLOCKED");
  }
  return resolvedTarget;
}

/**
 * Safely reads a dynamically uploaded project image file inside `baseDir`.
 * Rejects invalid filenames before filesystem access, blocks symlinks and
 * path/realpath escapes, and never returns filesystem paths or internal error details.
 *
 * @param {string} fileName
 * @param {string} [baseDir=getProjectUploadsDir()]
 * @returns {Promise<
 *   | {ok: true, buffer: Buffer, mimeType: string, size: number}
 *   | {ok: false, status: number, code: string, message: string}
 * >}
 */
export async function readSafeProjectUploadFile(fileName, baseDir = getProjectUploadsDir()) {
  const mimeType = getUploadMimeTypeForFilename(fileName);
  if (!mimeType) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_FILENAME",
      message: "Invalid image filename.",
    };
  }

  let targetPath;
  const resolvedBase = path.resolve(baseDir);
  try {
    targetPath = resolveSafeUploadTarget(fileName, resolvedBase);
  } catch {
    return {
      ok: false,
      status: 400,
      code: "INVALID_FILENAME",
      message: "Invalid image filename.",
    };
  }

  try {
    const realBase = await fs.realpath(resolvedBase);
    const linkStat = await fs.lstat(targetPath);

    if (linkStat.isSymbolicLink() || !linkStat.isFile()) {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        message: "Image not found.",
      };
    }

    const realTarget = await fs.realpath(targetPath);
    if (!realTarget.startsWith(realBase + path.sep)) {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        message: "Image not found.",
      };
    }

    const buffer = await fs.readFile(realTarget);
    return {
      ok: true,
      buffer,
      mimeType,
      size: buffer.byteLength,
    };
  } catch (err) {
    if (err?.code === "ENOENT" || err?.code === "ENOTDIR") {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        message: "Image not found.",
      };
    }

    console.error("[media.upload] Failed reading project upload file:", err?.code || err?.message);
    return {
      ok: false,
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Failed to load requested image.",
    };
  }
}

/**
 * Reads and bounds a multipart/form-data request body BEFORE invoking FormData parsing.
 * Enforces `maxBytes` against both declared Content-Length and actual streamed bytes
 * (protecting against chunked transfers and spoofed Content-Length headers).
 *
 * @param {Request} request
 * @param {Object} [options]
 * @param {number} [options.maxBytes=MAX_MULTIPART_BODY_BYTES]
 * @param {number} [options.timeoutMs=MULTIPART_READ_TIMEOUT_MS]
 * @returns {Promise<
 *   | {ok: true, formData: FormData}
 *   | {ok: false, status: number, error: string, message: string, headers?: Record<string, string>}
 * >}
 */
export async function readBoundedMultipartFormData(
  request,
  { maxBytes = MAX_MULTIPART_BODY_BYTES, timeoutMs = MULTIPART_READ_TIMEOUT_MS } = {}
) {
  const contentType = request?.headers?.get("content-type") || "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    return {
      ok: false,
      status: 415,
      error: "UNSUPPORTED_MEDIA_TYPE",
      message: "Content-Type must be multipart/form-data",
    };
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    if (!/^\d+$/.test(contentLengthHeader.trim())) {
      return {
        ok: false,
        status: 400,
        error: "VALIDATION_ERROR",
        message: "درخواست آپلود معتبر نیست.",
      };
    }
    const contentLength = Number(contentLengthHeader.trim());
    if (!Number.isSafeInteger(contentLength) || contentLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "PAYLOAD_TOO_LARGE",
        message: "حجم فایل از سقف مجاز (۱۰ مگابایت) بیشتر است.",
        headers: { Connection: "close" },
      };
    }
  }

  if (!request.body || typeof request.body.getReader !== "function") {
    return {
      ok: false,
      status: 400,
      error: "VALIDATION_ERROR",
      message: "درخواست آپلود معتبر نیست.",
    };
  }

  const chunks = [];
  let totalBytes = 0;
  let overflow = false;
  const reader = request.body.getReader();

  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("BODY_TIMEOUT"));
    }, timeoutMs);
    if (typeof timer.unref === "function") timer.unref();
  });

  try {
    while (true) {
      const readPromise = reader.read();
      readPromise.catch(() => {});

      const { done, value } = await Promise.race([readPromise, timeoutPromise]);
      if (done) break;

      if (value && value.byteLength > 0) {
        if (totalBytes + value.byteLength > maxBytes) {
          overflow = true;
          break;
        }
        chunks.push(value);
        totalBytes += value.byteLength;
      }
    }
  } catch (err) {
    if (err?.message === "BODY_TIMEOUT") {
      return {
        ok: false,
        status: 408,
        error: "REQUEST_TIMEOUT",
        message: "مهلت ارسال فایل به پایان رسید.",
        headers: { Connection: "close" },
      };
    }
    return {
      ok: false,
      status: 400,
      error: "VALIDATION_ERROR",
      message: "درخواست آپلود معتبر نیست.",
    };
  } finally {
    clearTimeout(timer);
    try {
      reader.releaseLock();
    } catch {
      // Safe absorption if reader was already released
    }
  }

  if (overflow) {
    return {
      ok: false,
      status: 413,
      error: "PAYLOAD_TOO_LARGE",
      message: "حجم فایل از سقف مجاز (۱۰ مگابایت) بیشتر است.",
      headers: { Connection: "close" },
    };
  }

  if (totalBytes === 0) {
    return {
      ok: false,
      status: 400,
      error: "VALIDATION_ERROR",
      message: "درخواست آپلود معتبر نیست.",
    };
  }

  try {
    const bodyBuffer = Buffer.concat(chunks, totalBytes);
    const boundedRequest = new Request(request.url || "http://localhost/api/admin/media/upload", {
      method: "POST",
      headers: { "content-type": contentType },
      body: bodyBuffer,
    });
    const formData = await boundedRequest.formData();
    return { ok: true, formData };
  } catch {
    return {
      ok: false,
      status: 400,
      error: "VALIDATION_ERROR",
      message: "درخواست آپلود معتبر نیست.",
    };
  }
}
