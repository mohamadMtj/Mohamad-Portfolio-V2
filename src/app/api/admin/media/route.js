import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  resolveClientIp,
  parseAndValidateAdminBody,
  mapAdminServiceError,
} from "@/modules/admin/admin.guard.js";
import { adminMediaService } from "@/modules/media/admin.media.service.js";

export const runtime = "nodejs";

export async function GET(request) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const search = url.searchParams.get("search") || null;
  const mimeType = url.searchParams.get("mimeType") || null;
  const page = parseInt(url.searchParams.get("page"), 10) || 1;
  const limit = parseInt(url.searchParams.get("limit"), 10) || 20;

  const result = await adminMediaService.getMedia({ search, mimeType, page, limit });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 200 });
}

export async function POST(request) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const originResult = enforceSameOrigin(request);
  if (!originResult.ok) return originResult.response;

  const bodyResult = await parseAndValidateAdminBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const adminId = auth.admin.id;
  const ipAddress = resolveClientIp(request);

  const result = await adminMediaService.createMedia(bodyResult.data, { adminId, ipAddress });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 201 });
}
