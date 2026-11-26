import fs from "node:fs/promises";
import path from "node:path";
import { adminMediaRepository } from "./admin.media.repository.js";
import {
  MAX_UPLOAD_IMAGE_BYTES,
  detectImageFormat,
  normalizeDeclaredMimeType,
  sanitizeOriginalFilename,
  generateSafeUploadFilename,
  resolveSafeUploadTarget,
  getProjectUploadsDir,
} from "./media.upload.js";

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/svg+xml",
  "image/gif",
  "application/pdf",
];
const MAX_FILE_SIZE_BYTES = MAX_UPLOAD_IMAGE_BYTES; // 10 MB

export const adminMediaService = {
  async getMedia(query = {}) {
    try {
      const result = await adminMediaRepository.findAllMedia(query);
      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.media.service] Error in getMedia:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch media assets" };
    }
  },

  async getMediaById(id) {
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
    try {
      const media = await adminMediaRepository.findMediaById(id.trim());
      if (!media) return { ok: false, code: "MEDIA_NOT_FOUND" };
      const refs = await adminMediaRepository.countMediaReferences(id.trim());
      return { ok: true, data: { ...media, references: refs } };
    } catch (e) {
      console.error("[admin.media.service] Error in getMediaById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch media asset" };
    }
  },

  async createMedia(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    const fileName = typeof payload.fileName === "string" ? payload.fileName.trim() : "";
    if (!fileName) fieldErrors.fileName = "FILE_NAME_REQUIRED";

    const originalName = typeof payload.originalName === "string" ? payload.originalName.trim() : fileName;
    if (!originalName) fieldErrors.originalName = "ORIGINAL_NAME_REQUIRED";

    const mimeType = typeof payload.mimeType === "string" ? payload.mimeType.trim().toLowerCase() : "";
    if (!mimeType || !ALLOWED_MIME_TYPES.includes(mimeType)) {
      fieldErrors.mimeType = "INVALID_OR_UNSUPPORTED_MIME_TYPE";
    }

    const fileSize = parseInt(payload.fileSize, 10);
    if (isNaN(fileSize) || fileSize <= 0 || fileSize > MAX_FILE_SIZE_BYTES) {
      fieldErrors.fileSize = "INVALID_FILE_SIZE";
    }

    const fileUrl = typeof payload.fileUrl === "string" ? payload.fileUrl.trim() : "";
    if (!fileUrl) fieldErrors.fileUrl = "FILE_URL_REQUIRED";

    const altText = payload.altText ? String(payload.altText).trim() : null;

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminMediaRepository.runInTransaction(async (tx) => {
        const created = await adminMediaRepository.createMedia(
          { fileName, originalName, mimeType, fileSize, fileUrl, altText },
          tx
        );

        await adminMediaRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_MEDIA_ASSET",
            entityId: created.id,
            details: { fileName, mimeType, fileSize },
            ipAddress,
          },
          tx
        );

        return created;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.media.service] Error in createMedia:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to register media asset" };
    }
  },

  /**
   * Validates, stores locally under `public/uploads/projects/`, and registers
   * an uploaded image file as a MediaAsset in PostgreSQL.
   *
   * @param {Object} fileInput
   * @param {Buffer|Uint8Array} fileInput.buffer
   * @param {string} [fileInput.originalName]
   * @param {string} [fileInput.declaredMimeType]
   * @param {string|null} [fileInput.altText]
   * @param {{adminId: string, ipAddress?: string|null}} ctx
   * @param {Object} [deps] - Optional IO overrides for testing
   */
  async uploadMediaImage(
    { buffer, originalName, declaredMimeType, altText = null },
    { adminId, ipAddress = null } = {},
    deps = {}
  ) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!buffer || typeof buffer.length !== "number" || buffer.length <= 0) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "فایل تصویر انتخاب نشده یا خالی است.",
        fieldErrors: { file: "FILE_REQUIRED" },
      };
    }

    if (buffer.length > MAX_FILE_SIZE_BYTES) {
      return {
        ok: false,
        code: "PAYLOAD_TOO_LARGE",
        message: "حجم فایل از سقف مجاز (۱۰ مگابایت) بیشتر است.",
      };
    }

    const detected = detectImageFormat(buffer);
    if (!detected) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "فرمت واقعی فایل پشتیبانی نمی‌شود. تنها تصاویر JPEG، PNG، WebP و GIF مجاز هستند.",
        fieldErrors: { file: "INVALID_OR_UNSUPPORTED_IMAGE_FORMAT" },
      };
    }

    const normalizedDeclared = normalizeDeclaredMimeType(declaredMimeType);
    if (normalizedDeclared && normalizedDeclared !== detected.mimeType) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "نوع فایل با محتوای واقعی تصویر مطابقت ندارد.",
        fieldErrors: { file: "MIME_MISMATCH" },
      };
    }

    const safeFileName = generateSafeUploadFilename(detected.extension);
    const cleanOriginalName = sanitizeOriginalFilename(originalName, detected.extension);
    const cleanAltText = altText && typeof altText === "string" ? altText.trim().slice(0, 200) || null : null;
    const uploadDir = deps.uploadDir || getProjectUploadsDir();
    const targetPath = resolveSafeUploadTarget(safeFileName, uploadDir);
    const publicFileUrl = `/uploads/projects/${safeFileName}`;

    const writeFileImpl =
      deps.writeFile ||
      (async (destPath, content) => {
        await fs.mkdir(uploadDir, { recursive: true });
        await fs.writeFile(destPath, content, { flag: "wx" });
      });
    const removeFileImpl =
      deps.removeFile ||
      (async (destPath) => {
        await fs.unlink(destPath).catch(() => {});
      });

    try {
      await writeFileImpl(targetPath, buffer);
    } catch (err) {
      console.error("[admin.media.service] Failed writing uploaded file:", err?.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "خطا در ذخیره‌سازی فایل روی سرور" };
    }

    try {
      const created = await adminMediaRepository.runInTransaction(async (tx) => {
        const asset = await adminMediaRepository.createMedia(
          {
            fileName: safeFileName,
            originalName: cleanOriginalName,
            mimeType: detected.mimeType,
            fileSize: buffer.length,
            fileUrl: publicFileUrl,
            altText: cleanAltText,
          },
          tx
        );

        await adminMediaRepository.createActivityLog(
          {
            adminId,
            action: "UPLOAD_MEDIA_ASSET",
            entityId: asset.id,
            details: {
              fileName: safeFileName,
              mimeType: detected.mimeType,
              fileSize: buffer.length,
            },
            ipAddress,
          },
          tx
        );

        return asset;
      });

      return { ok: true, data: created };
    } catch (e) {
      await removeFileImpl(targetPath);
      console.error("[admin.media.service] Error saving uploaded MediaAsset:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "خطا در ثبت اطلاعات تصویر در کتابخانه رسانه" };
    }
  },

  async updateMedia(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminMediaRepository.findMediaById(id.trim());
    if (!existing) return { ok: false, code: "MEDIA_NOT_FOUND" };

    const altText = payload.altText !== undefined ? (payload.altText ? String(payload.altText).trim() : null) : existing.altText;
    const originalName = payload.originalName ? String(payload.originalName).trim() : existing.originalName;

    try {
      const result = await adminMediaRepository.runInTransaction(async (tx) => {
        const updated = await adminMediaRepository.updateMedia(
          existing.id,
          { altText, originalName },
          tx
        );

        await adminMediaRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_MEDIA_ASSET",
            entityId: existing.id,
            details: { updatedFields: Object.keys(payload) },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.media.service] Error in updateMedia:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update media asset" };
    }
  },

  async deleteMedia(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminMediaRepository.findMediaById(id.trim());
    if (!existing) return { ok: false, code: "MEDIA_NOT_FOUND" };

    // Referential integrity check: prevent deletion of media referenced anywhere
    const refs = await adminMediaRepository.countMediaReferences(existing.id);
    if (refs.total > 0) {
      return {
        ok: false,
        code: "MEDIA_IN_USE",
        message: `این فایل رسانه در ${refs.total} بخش از سامانه استفاده شده است و حذف آن مجاز نیست.`,
        details: refs,
      };
    }

    try {
      const result = await adminMediaRepository.runInTransaction(async (tx) => {
        const deleted = await adminMediaRepository.deleteMedia(existing.id, tx);

        await adminMediaRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_MEDIA_ASSET",
            entityId: existing.id,
            details: { fileName: existing.fileName, fileUrl: existing.fileUrl },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.media.service] Error in deleteMedia:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete media asset" };
    }
  },
};
