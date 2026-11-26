import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  mapAdminServiceError,
} from "@/modules/admin/admin.guard.js";
import { adminContactService } from "@/modules/contact/admin.contact.service.js";

export const runtime = "nodejs";

export async function GET(request) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const status = url.searchParams.get("status") || null;
  const search = url.searchParams.get("search") || null;
  const page = parseInt(url.searchParams.get("page"), 10) || 1;
  const limit = parseInt(url.searchParams.get("limit"), 10) || 20;

  const result = await adminContactService.getMessages({ status, search, page, limit });
  if (!result.ok) return mapAdminServiceError(result);

  return NextResponse.json({ ok: true, data: result.data }, { status: 200 });
}
