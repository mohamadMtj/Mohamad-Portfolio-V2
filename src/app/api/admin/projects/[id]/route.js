import { NextResponse } from "next/server.js";
import {
  authenticateAdminRequest,
  enforceSameOrigin,
  parseAndValidateProjectBody,
  mapServiceErrorToResponse,
  resolveClientIp,
} from "../../../../../modules/projects/admin.projects.guard.js";
import { adminProjectsService } from "../../../../../modules/projects/admin.projects.service.js";
import { revalidatePublicProjectPaths } from "../../../../../modules/projects/projects.revalidation.js";

export const runtime = "nodejs";

/**
 * GET /api/admin/projects/[id]
 * Retrieves full project detail by ID for CMS editing.
 */
export async function GET(request, { params }) {
  // 1. Session Authentication
  const authResult = await authenticateAdminRequest(request);
  if (!authResult.ok) {
    return authResult.response;
  }

  // 2. Await & Validate Route Parameter (Next.js 15)
  const { id } = await params;
  if (!id || typeof id !== "string" || !id.trim()) {
    return NextResponse.json(
      { error: "INVALID_ID", message: "Project ID is required" },
      { status: 400 }
    );
  }

  // 3. Service Call
  const serviceResult = await adminProjectsService.getProjectById(id.trim());
  if (!serviceResult.ok) {
    return mapServiceErrorToResponse(serviceResult);
  }

  return NextResponse.json({ ok: true, data: serviceResult.data }, { status: 200 });
}

/**
 * PUT /api/admin/projects/[id]
 * Updates an existing project, independently updating translations and syncing technologies.
 */
export async function PUT(request, { params }) {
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

  // 3. Await & Validate Route Parameter (Next.js 15)
  const { id } = await params;
  if (!id || typeof id !== "string" || !id.trim()) {
    return NextResponse.json(
      { error: "INVALID_ID", message: "Project ID is required" },
      { status: 400 }
    );
  }

  // 4. Body Ingestion & Parsing (up to 64 KB)
  const bodyResult = await parseAndValidateProjectBody(request);
  if (!bodyResult.ok) {
    return bodyResult.response;
  }

  // 5. Resolve Context Metadata (adminId strictly from validated session)
  const adminId = authResult.admin.id;
  const ipAddress = resolveClientIp(request);

  // 6. Service Call
  const serviceResult = await adminProjectsService.updateProject(id.trim(), bodyResult.data, {
    adminId,
    ipAddress,
  });

  if (!serviceResult.ok) {
    return mapServiceErrorToResponse(serviceResult);
  }

  revalidatePublicProjectPaths([serviceResult.previousSlug, serviceResult.data?.slug]);

  return NextResponse.json({ ok: true, data: serviceResult.data }, { status: 200 });
}

/**
 * DELETE /api/admin/projects/[id]
 * Deletes a project and records ActivityLog in a single atomic transaction.
 */
export async function DELETE(request, { params }) {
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

  // 3. Await & Validate Route Parameter (Next.js 15)
  const { id } = await params;
  if (!id || typeof id !== "string" || !id.trim()) {
    return NextResponse.json(
      { error: "INVALID_ID", message: "Project ID is required" },
      { status: 400 }
    );
  }

  // 4. Resolve Context Metadata (adminId strictly from validated session)
  const adminId = authResult.admin.id;
  const ipAddress = resolveClientIp(request);

  // 5. Service Call
  const serviceResult = await adminProjectsService.deleteProject(id.trim(), {
    adminId,
    ipAddress,
  });

  if (!serviceResult.ok) {
    return mapServiceErrorToResponse(serviceResult);
  }

  revalidatePublicProjectPaths(serviceResult.data?.slug);

  return NextResponse.json({ ok: true, data: serviceResult.data }, { status: 200 });
}

export async function POST() {
  return NextResponse.json(
    { error: "Method Not Allowed" },
    { status: 405, headers: { Allow: "GET, PUT, DELETE" } }
  );
}

export async function PATCH() {
  return NextResponse.json(
    { error: "Method Not Allowed" },
    { status: 405, headers: { Allow: "GET, PUT, DELETE" } }
  );
}
