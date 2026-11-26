import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  resolveClientIp,
  parseAndValidateAdminBody,
  mapAdminServiceError,
} from "@/modules/admin/admin.guard.js";
import { adminCategoriesService } from "@/modules/categories/admin.categories.service.js";

export const runtime = "nodejs";

export async function GET(request) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const result = await adminCategoriesService.getTechnologies();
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

  const result = await adminCategoriesService.createTechnology(bodyResult.data, { adminId, ipAddress });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 201 });
}
