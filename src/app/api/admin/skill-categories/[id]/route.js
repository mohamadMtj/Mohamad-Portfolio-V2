import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  resolveClientIp,
  parseAndValidateAdminBody,
  mapAdminServiceError,
} from "@/modules/admin/admin.guard.js";
import { adminSkillsService } from "@/modules/skills/admin.skills.service.js";

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const result = await adminSkillsService.getSkillCategoryById(id);
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 200 });
}

export async function PUT(request, { params }) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const originResult = enforceSameOrigin(request);
  if (!originResult.ok) return originResult.response;

  const { id } = await params;
  const bodyResult = await parseAndValidateAdminBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const adminId = auth.admin.id;
  const ipAddress = resolveClientIp(request);

  const result = await adminSkillsService.updateSkillCategory(id, bodyResult.data, { adminId, ipAddress });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 200 });
}

export async function DELETE(request, { params }) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const originResult = enforceSameOrigin(request);
  if (!originResult.ok) return originResult.response;

  const { id } = await params;
  const adminId = auth.admin.id;
  const ipAddress = resolveClientIp(request);

  const result = await adminSkillsService.deleteSkillCategory(id, { adminId, ipAddress });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 200 });
}
