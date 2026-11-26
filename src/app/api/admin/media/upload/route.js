import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  resolveClientIp,
  mapAdminServiceError,
} from "../../../../../modules/admin/admin.guard.js";
import { adminMediaService } from "../../../../../modules/media/admin.media.service.js";
import {
  MAX_UPLOAD_IMAGE_BYTES,
  readBoundedMultipartFormData,
} from "../../../../../modules/media/media.upload.js";

export const runtime = "nodejs";

/**
 * Handles authenticated Admin multipart/form-data image uploads
 * for Project Cover Images and the Media Library.
 *
 * @param {Request} request
 */
export async function POST(request) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const originResult = enforceSameOrigin(request);
  if (!originResult.ok) return originResult.response;

  const bodyResult = await readBoundedMultipartFormData(request, {
    maxBytes: MAX_UPLOAD_IMAGE_BYTES + 256 * 1024,
  });
  if (!bodyResult.ok) {
    return NextResponse.json(
      {
        error: bodyResult.error,
        message: bodyResult.message,
      },
      { status: bodyResult.status, headers: bodyResult.headers }
    );
  }

  const formData = bodyResult.formData;

  const file = formData.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "لطفاً یک فایل تصویر معتبر انتخاب کنید.",
        fieldErrors: { file: "FILE_REQUIRED" },
      },
      { status: 400 }
    );
  }

  if (typeof file.size === "number" && file.size > MAX_UPLOAD_IMAGE_BYTES) {
    return NextResponse.json(
      {
        error: "PAYLOAD_TOO_LARGE",
        message: "حجم فایل از سقف مجاز (۱۰ مگابایت) بیشتر است.",
      },
      { status: 413 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const rawAltText = formData.get("altText");
  const altText = typeof rawAltText === "string" ? rawAltText : null;

  const result = await adminMediaService.uploadMediaImage(
    {
      buffer,
      originalName: file.name,
      declaredMimeType: file.type,
      altText,
    },
    {
      adminId: auth.admin.id,
      ipAddress: resolveClientIp(request),
    }
  );

  if (!result.ok) {
    if (result.code === "PAYLOAD_TOO_LARGE") {
      return NextResponse.json(
        { error: "PAYLOAD_TOO_LARGE", message: result.message },
        { status: 413 }
      );
    }
    return mapAdminServiceError(result);
  }

  return NextResponse.json({ ok: true, data: result.data }, { status: 201 });
}
