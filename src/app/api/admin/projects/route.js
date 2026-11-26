import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  parseAndValidateProjectBody,
  parseAndValidateProjectQueryParams,
  mapServiceErrorToResponse,
  resolveClientIp,
} from "../../../../modules/projects/admin.projects.guard.js";
import { adminProjectsService } from "../../../../modules/projects/admin.projects.service.js";
import { revalidatePublicProjectPaths } from "../../../../modules/projects/projects.revalidation.js";

export const runtime = "nodejs";

/**
 * GET /api/admin/projects
 * Paginated and filtered project listing for the Admin CMS.
 */
export async function GET(request) {
  // 1. Session Authentication
  const authResult = await authenticateAdminRequest(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  // 2. Query Parameter Parsing & Validation
  const { searchParams } = new URL(request.url);
  const queryResult = parseAndValidateProjectQueryParams(searchParams);
  if (!queryResult.ok) {
    return queryResult.response;
  }

  // 3. Service Call
  const serviceResult = await adminProjectsService.listProjects(queryResult.data);
  if (!serviceResult.ok) {
    return mapServiceErrorToResponse(serviceResult);
  }

  return NextResponse.json({ ok: true, data: serviceResult.data }, { status: 200 });
}

/**
 * POST /api/admin/projects
 * Creates a new project and records ActivityLog in a single atomic transaction.
 */
export async function POST(request) {
  // 1. Session Authentication
  const authResult = await authenticateAdminRequest(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  // 2. Same-Origin Guard
  const originResult = enforceSameOrigin(request);
  if (!originResult.ok) {
    return originResult.response;
  }

  // 3. Body Stream Ingestion & Parsing (up to 64 KB)
  const bodyResult = await parseAndValidateProjectBody(request);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  // 4. Resolve Context Metadata (adminId strictly from validated session)
  const adminId = authResult.admin.id;
  const ipAddress = resolveClientIp(request);

  // 5. Service Call
  const serviceResult = await adminProjectsService.createProject(bodyResult.data, {
    adminId,
    ipAddress,
  });

  if (!serviceResult.ok) {
    return mapServiceErrorToResponse(serviceResult);
  }

  revalidatePublicProjectPaths(serviceResult.data?.slug);

  return NextResponse.json({ ok: true, data: serviceResult.data }, { status: 201 });
}

export async function PUT() {
  return NextResponse.json(
    { error: "Method Not Allowed" },
    { status: 405, headers: { Allow: "GET, POST" } }
  );
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Method Not Allowed" },
    { status: 405, headers: { Allow: "GET, POST" } }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: "Method Not Allowed" },
    { status: 405, headers: { Allow: "GET, POST" } }
  );
}
