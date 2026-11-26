import test from "node:test";
import assert from "node:assert/strict";
import { GET as listProjectsRoute, POST as createProjectRoute, PUT as invalidPutRoute } from "../src/app/api/admin/projects/route.js";
import {
  GET as getProjectRoute,
  PUT as updateProjectRoute,
  DELETE as deleteProjectRoute,
  POST as invalidPostOnIdRoute,
} from "../src/app/api/admin/projects/[id]/route.js";
import { authService } from "../src/modules/auth/auth.service.js";
import { adminProjectsService } from "../src/modules/projects/admin.projects.service.js";

// Standard mock authenticated admin context
const MOCK_ADMIN = {
  id: "admin_verified_123",
  username: "superadmin",
  email: "admin@example.com",
  role: "SUPER_ADMIN",
  isActive: true,
};

const MOCK_SESSION = {
  id: "sess_456",
  token: "hashed_token",
  adminId: MOCK_ADMIN.id,
};

function createMockRequest(url, { method = "GET", headers = {}, body = null } = {}) {
  const reqHeaders = { ...headers };
  const init = { method, headers: reqHeaders };
  if (body !== null && method !== "GET" && method !== "HEAD") {
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  return new Request(url, init);
}

test("admin.projects.api - Authentication: 401 on missing or invalid session", async () => {
  const origValidate = authService.validateSession;

  try {
    authService.validateSession = async () => null;

    // 1. Missing session cookie on GET
    const reqNoCookie = createMockRequest("http://localhost:3000/api/admin/projects");
    const resNoCookie = await listProjectsRoute(reqNoCookie);
    assert.equal(resNoCookie.status, 401);
    const bodyNoCookie = await resNoCookie.json();
    assert.equal(bodyNoCookie.error, "UNAUTHORIZED");

    // 2. Invalid session token on POST
    const reqInvalid = createMockRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        Cookie: "session_id=invalid_token",
      },
      body: { slug: "test" },
    });
    const resInvalid = await createProjectRoute(reqInvalid);
    assert.equal(resInvalid.status, 401);

    // 3. Missing session on dynamic GET by ID
    const reqNoCookieId = createMockRequest("http://localhost:3000/api/admin/projects/proj_1");
    const resNoCookieId = await getProjectRoute(reqNoCookieId, { params: Promise.resolve({ id: "proj_1" }) });
    assert.equal(resNoCookieId.status, 401);
  } finally {
    authService.validateSession = origValidate;
  }
});

test("admin.projects.api - CSRF: 403 on missing or mismatched Origin on mutating routes", async () => {
  const origValidate = authService.validateSession;

  try {
    authService.validateSession = async (token) => {
      if (token === "valid_token") return { admin: MOCK_ADMIN, session: MOCK_SESSION };
      return null;
    };

    // 1. Missing Origin on POST -> 403
    const reqNoOriginPost = createMockRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: "session_id=valid_token",
      },
      body: { slug: "test" },
    });
    const resNoOriginPost = await createProjectRoute(reqNoOriginPost);
    assert.equal(resNoOriginPost.status, 403);
    const bodyNoOrigin = await resNoOriginPost.json();
    assert.equal(bodyNoOrigin.error, "FORBIDDEN");

    // 2. Mismatched Origin on PUT -> 403
    const reqMismatchedPut = createMockRequest("http://localhost:3000/api/admin/projects/proj_1", {
      method: "PUT",
      headers: {
        Origin: "http://malicious-website.com",
        "Content-Type": "application/json",
        Cookie: "session_id=valid_token",
      },
      body: { slug: "test" },
    });
    const resMismatchedPut = await updateProjectRoute(reqMismatchedPut, {
      params: Promise.resolve({ id: "proj_1" }),
    });
    assert.equal(resMismatchedPut.status, 403);

    // 3. Mismatched Origin on DELETE -> 403
    const reqMismatchedDel = createMockRequest("http://localhost:3000/api/admin/projects/proj_1", {
      method: "DELETE",
      headers: {
        Origin: "http://attacker.com",
        Cookie: "session_id=valid_token",
      },
    });
    const resMismatchedDel = await deleteProjectRoute(reqMismatchedDel, {
      params: Promise.resolve({ id: "proj_1" }),
    });
    assert.equal(resMismatchedDel.status, 403);

    // 4. Safe GET without Origin -> 200 allowed
    const origList = adminProjectsService.listProjects;
    try {
      adminProjectsService.listProjects = async () => ({
        ok: true,
        data: { projects: [], total: 0, page: 1, limit: 10, totalPages: 1 },
      });
      const reqGet = createMockRequest("http://localhost:3000/api/admin/projects", {
        headers: { Cookie: "session_id=valid_token" },
      });
      const resGet = await listProjectsRoute(reqGet);
      assert.equal(resGet.status, 200);
    } finally {
      adminProjectsService.listProjects = origList;
    }
  } finally {
    authService.validateSession = origValidate;
  }
});

test("admin.projects.api - Body & Content-Type validation (415, 413, 400)", async () => {
  const origValidate = authService.validateSession;

  try {
    authService.validateSession = async () => ({ admin: MOCK_ADMIN, session: MOCK_SESSION });

    // 1. Missing or non-JSON Content-Type -> 415
    const reqNonJson = createMockRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "text/plain",
        Cookie: "session_id=valid_token",
      },
      body: "plain text",
    });
    const resNonJson = await createProjectRoute(reqNonJson);
    assert.equal(resNonJson.status, 415);
    const bodyNonJson = await resNonJson.json();
    assert.equal(bodyNonJson.error, "UNSUPPORTED_MEDIA_TYPE");

    // 2. Malformed JSON -> 400
    const reqMalformed = createMockRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        Cookie: "session_id=valid_token",
      },
      body: "{ unclosed_json: ",
    });
    const resMalformed = await createProjectRoute(reqMalformed);
    assert.equal(resMalformed.status, 400);

    // 3. Oversized payload via Content-Length (> 64 KB) -> 413
    const reqOversized = createMockRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        "Content-Length": "70000",
        Cookie: "session_id=valid_token",
      },
      body: JSON.stringify({ slug: "test" }),
    });
    const resOversized = await createProjectRoute(reqOversized);
    assert.equal(resOversized.status, 413);

    // 4. Missing body on POST -> 400
    const reqEmptyBody = createMockRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        Cookie: "session_id=valid_token",
      },
      body: "",
    });
    const resEmptyBody = await createProjectRoute(reqEmptyBody);
    assert.equal(resEmptyBody.status, 400);
  } finally {
    authService.validateSession = origValidate;
  }
});

test("admin.projects.api - Query parameter validation on GET /api/admin/projects", async () => {
  const origValidate = authService.validateSession;

  try {
    authService.validateSession = async () => ({ admin: MOCK_ADMIN, session: MOCK_SESSION });

    // Invalid page (non-integer) -> 400
    const resBadPage = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects?page=abc", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resBadPage.status, 400);
    const bodyBadPage = await resBadPage.json();
    assert.equal(bodyBadPage.error, "INVALID_QUERY");

    // Invalid limit (> 50) -> 400
    const resBadLimit = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects?limit=999", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resBadLimit.status, 400);

    // Invalid status enum -> 400
    const resBadStatus = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects?status=INVALID_STATUS", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resBadStatus.status, 400);

    // Invalid locale enum -> 400
    const resBadLocale = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects?locale=de", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resBadLocale.status, 400);

    // Invalid sortBy enum -> 400
    const resBadSortBy = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects?sortBy=invalidField", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resBadSortBy.status, 400);

    // Invalid sortOrder enum -> 400
    const resBadSortOrder = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects?sortOrder=sideways", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resBadSortOrder.status, 400);

    // Invalid isFeatured enum -> 400
    const resBadFeatured = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects?isFeatured=notABool", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resBadFeatured.status, 400);

    // Search query too long (> 100) -> 400
    const longSearch = "a".repeat(105);
    const resLongSearch = await listProjectsRoute(
      createMockRequest(`http://localhost:3000/api/admin/projects?search=${longSearch}`, {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resLongSearch.status, 400);
  } finally {
    authService.validateSession = origValidate;
  }
});

test("admin.projects.api - Untrusted adminId in request payload is strictly ignored", async () => {
  const origValidate = authService.validateSession;
  const origCreate = adminProjectsService.createProject;
  let contextReceived = null;

  try {
    authService.validateSession = async () => ({ admin: MOCK_ADMIN, session: MOCK_SESSION });

    adminProjectsService.createProject = async (payload, context) => {
      contextReceived = context;
      return { ok: true, data: { id: "proj_new", slug: payload.slug } };
    };

    // Client attempts to inject malicious adminId in request body
    const req = createMockRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        Cookie: "session_id=valid_token",
      },
      body: {
        slug: "safe-project",
        adminId: "malicious_attacker_id", // Should be ignored!
      },
    });

    const res = await createProjectRoute(req);
    assert.equal(res.status, 201);
    assert.ok(contextReceived);
    // Verified: adminId passed to service is strictly from validated session, NOT request body!
    assert.equal(contextReceived.adminId, MOCK_ADMIN.id);
    assert.notEqual(contextReceived.adminId, "malicious_attacker_id");
  } finally {
    authService.validateSession = origValidate;
    adminProjectsService.createProject = origCreate;
  }
});

test("admin.projects.api - Successful CRUD operations and service error mappings", async () => {
  const origValidate = authService.validateSession;
  const origList = adminProjectsService.listProjects;
  const origCreate = adminProjectsService.createProject;
  const origGet = adminProjectsService.getProjectById;
  const origUpdate = adminProjectsService.updateProject;
  const origDelete = adminProjectsService.deleteProject;

  try {
    authService.validateSession = async () => ({ admin: MOCK_ADMIN, session: MOCK_SESSION });

    // 1. GET list -> 200 OK
    adminProjectsService.listProjects = async () => ({
      ok: true,
      data: { projects: [{ id: "p1", slug: "slug-1" }], total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    const resList = await listProjectsRoute(
      createMockRequest("http://localhost:3000/api/admin/projects", {
        headers: { Cookie: "session_id=valid_token" },
      })
    );
    assert.equal(resList.status, 200);
    const bodyList = await resList.json();
    assert.equal(bodyList.ok, true);
    assert.equal(bodyList.data.total, 1);

    // 2. POST create -> 201 Created
    adminProjectsService.createProject = async () => ({
      ok: true,
      data: { id: "p2", slug: "new-slug" },
    });
    const resCreate = await createProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid_token",
        },
        body: { slug: "new-slug" },
      })
    );
    assert.equal(resCreate.status, 201);
    const bodyCreate = await resCreate.json();
    assert.equal(bodyCreate.ok, true);
    assert.equal(bodyCreate.data.id, "p2");

    // 3. POST create duplicate slug -> 409 Conflict
    adminProjectsService.createProject = async () => ({
      ok: false,
      code: "SLUG_ALREADY_EXISTS",
      message: "Project slug already exists",
    });
    const resDup = await createProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid_token",
        },
        body: { slug: "duplicate-slug" },
      })
    );
    assert.equal(resDup.status, 409);
    const bodyDup = await resDup.json();
    assert.equal(bodyDup.error, "SLUG_ALREADY_EXISTS");

    // 4. POST create validation error -> 400 Bad Request with fieldErrors
    adminProjectsService.createProject = async () => ({
      ok: false,
      code: "VALIDATION_ERROR",
      fieldErrors: { fa_title: "PERSIAN_TITLE_REQUIRED" },
    });
    const resVal = await createProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid_token",
        },
        body: { slug: "invalid" },
      })
    );
    assert.equal(resVal.status, 400);
    const bodyVal = await resVal.json();
    assert.equal(bodyVal.error, "VALIDATION_ERROR");
    assert.equal(bodyVal.fieldErrors.fa_title, "PERSIAN_TITLE_REQUIRED");

    // 5. GET detail by ID -> 200 OK
    adminProjectsService.getProjectById = async (id) => ({
      ok: true,
      data: { id, slug: "detail-slug", translations: [] },
    });
    const resGetDetail = await getProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects/proj_100", {
        headers: { Cookie: "session_id=valid_token" },
      }),
      { params: Promise.resolve({ id: "proj_100" }) }
    );
    assert.equal(resGetDetail.status, 200);

    // 6. GET detail not found -> 404 Not Found
    adminProjectsService.getProjectById = async () => ({
      ok: false,
      code: "PROJECT_NOT_FOUND",
      message: "Project not found",
    });
    const resNotFound = await getProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects/nonexistent", {
        headers: { Cookie: "session_id=valid_token" },
      }),
      { params: Promise.resolve({ id: "nonexistent" }) }
    );
    assert.equal(resNotFound.status, 404);
    const bodyNotFound = await resNotFound.json();
    assert.equal(bodyNotFound.error, "NOT_FOUND");

    // 7. PUT update -> 200 OK
    adminProjectsService.updateProject = async (id, data) => ({
      ok: true,
      data: { id, slug: data.slug || "updated" },
    });
    const resUpdate = await updateProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects/proj_100", {
        method: "PUT",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid_token",
        },
        body: { slug: "updated-slug" },
      }),
      { params: Promise.resolve({ id: "proj_100" }) }
    );
    assert.equal(resUpdate.status, 200);

    // 8. DELETE project -> 200 OK
    adminProjectsService.deleteProject = async (id) => ({
      ok: true,
      data: { id, slug: "deleted-slug" },
    });
    const resDelete = await deleteProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects/proj_100", {
        method: "DELETE",
        headers: {
          Origin: "http://localhost:3000",
          Cookie: "session_id=valid_token",
        },
      }),
      { params: Promise.resolve({ id: "proj_100" }) }
    );
    assert.equal(resDelete.status, 200);
    const bodyDelete = await resDelete.json();
    assert.equal(bodyDelete.ok, true);

    // 9. Empty or whitespace ID on detail -> 400 INVALID_ID
    const resEmptyId = await getProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects/   ", {
        headers: { Cookie: "session_id=valid_token" },
      }),
      { params: Promise.resolve({ id: "   " }) }
    );
    assert.equal(resEmptyId.status, 400);
    const bodyEmptyId = await resEmptyId.json();
    assert.equal(bodyEmptyId.error, "INVALID_ID");

    // 10. Service internal failure -> 500 INTERNAL_ERROR
    adminProjectsService.getProjectById = async () => ({
      ok: false,
      code: "INTERNAL_ERROR",
    });
    const resInternal = await getProjectRoute(
      createMockRequest("http://localhost:3000/api/admin/projects/proj_100", {
        headers: { Cookie: "session_id=valid_token" },
      }),
      { params: Promise.resolve({ id: "proj_100" }) }
    );
    assert.equal(resInternal.status, 500);
    const bodyInternal = await resInternal.json();
    assert.equal(bodyInternal.error, "INTERNAL_ERROR");

    // 11. Method not allowed on routes -> 405 with accurate Allow headers
    const resInvalidPut = await invalidPutRoute();
    assert.equal(resInvalidPut.status, 405);
    assert.equal(resInvalidPut.headers.get("Allow"), "GET, POST");

    const resInvalidPostOnId = await invalidPostOnIdRoute();
    assert.equal(resInvalidPostOnId.status, 405);
    assert.equal(resInvalidPostOnId.headers.get("Allow"), "GET, PUT, DELETE");
  } finally {
    authService.validateSession = origValidate;
    adminProjectsService.listProjects = origList;
    adminProjectsService.createProject = origCreate;
    adminProjectsService.getProjectById = origGet;
    adminProjectsService.updateProject = origUpdate;
    adminProjectsService.deleteProject = origDelete;
  }
});
