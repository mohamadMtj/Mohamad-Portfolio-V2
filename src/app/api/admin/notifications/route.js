import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  parseAndValidateAdminBody,
  mapAdminServiceError,
} from "@/modules/admin/admin.guard.js";
import { adminContactService } from "@/modules/contact/admin.contact.service.js";

export const runtime = "nodejs";

export async function GET(request) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const unreadOnly = url.searchParams.get("unreadOnly") === "true";
  const limit = parseInt(url.searchParams.get("limit"), 10) || 20;

  const result = await adminContactService.getNotifications({ limit, unreadOnly });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 200 });
}

export async function PATCH(request) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const originResult = enforceSameOrigin(request);
  if (!originResult.ok) return originResult.response;

  const bodyResult = await parseAndValidateAdminBody(request);
  if (!bodyResult.ok) return bodyResult.response;

  const { id, markAll } = bodyResult.data;
  const result = await adminContactService.markNotificationAsRead(id, { markAll: Boolean(markAll) });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data || { success: true } }, { status: 200 });
}
