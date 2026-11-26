import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { GET as getUploadedProjectMedia } from "../src/app/uploads/projects/[filename]/route.js";
import { POST as uploadMediaRoute } from "../src/app/api/admin/media/upload/route.js";
import { POST as createProjectRoute } from "../src/app/api/admin/projects/route.js";
import {
  GET as getProjectRoute,
  PUT as updateProjectRoute,
  DELETE as deleteProjectRoute,
} from "../src/app/api/admin/projects/[id]/route.js";
import { authService } from "../src/modules/auth/auth.service.js";
import { adminMediaService } from "../src/modules/media/admin.media.service.js";
import {
  MAX_MULTIPART_BODY_BYTES,
  MAX_UPLOAD_IMAGE_BYTES,
  getUploadMimeTypeForFilename,
  readBoundedMultipartFormData,
  readSafeProjectUploadFile,
} from "../src/modules/media/media.upload.js";
import { adminProjectsRepository } from "../src/modules/projects/admin.projects.repository.js";
import {
  adminProjectsService,
  validateFeaturedImageUrl,
} from "../src/modules/projects/admin.projects.service.js";
import {
  buildProjectRevalidationPaths,
  projectCacheRevalidator,
  revalidatePublicProjectPaths,
} from "../src/modules/projects/projects.revalidation.js";
import {
  DEFAULT_CREATE_FORM_STATE,
  mapServerErrorsToForm,
  validateFormMediaUrl,
  validateProjectCreateForm,
  validateProjectEditForm,
} from "../src/components/admin/projects/projectFormUtils.js";

const MOCK_ADMIN = {
  id: "admin_verified_prod",
  username: "superadmin",
  email: "admin@example.com",
  role: "SUPER_ADMIN",
  isActive: true,
};
const MOCK_SESSION = { id: "sess_prod", token: "hashed", adminId: MOCK_ADMIN.id };

const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);

// ─────────────────────────────────────────────────────────────────────────────
// 1. Dynamic Production Media Serving (GET /uploads/projects/[filename])
// ─────────────────────────────────────────────────────────────────────────────

test("Task 1 - readSafeProjectUploadFile validates filenames, headers, extensions, missing files, and escapes", async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "portfolio-media-audit-"));
  const uploadDir = path.join(tempRoot, "uploads");
  const outsideDir = path.join(tempRoot, "outside");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.mkdir(outsideDir, { recursive: true });

  try {
    // 1. Reject invalid filenames before filesystem access
    const invalidNames = [
      "",
      "../secret.png",
      "1700000000000-0123456789abcdef.svg",
      "1700000000000-0123456789abcdef.html",
      "1700000000000-0123456789abcde.png", // wrong hex length
      "arbitrary-name.jpg",
      "1700000000000-0123456789abcdef.jpg\0.png",
    ];

    for (const badName of invalidNames) {
      const badRes = await readSafeProjectUploadFile(badName, uploadDir);
      assert.equal(badRes.ok, false);
      assert.equal(badRes.status, 400);
      assert.equal(badRes.code, "INVALID_FILENAME");
      assert.equal(badRes.message.includes(tempRoot), false);
    }

    // 2. Missing valid filename -> clean 404 with no filesystem path leakage
    const missingRes = await readSafeProjectUploadFile("1700000000000-0123456789abcdef.png", uploadDir);
    assert.equal(missingRes.ok, false);
    assert.equal(missingRes.status, 404);
    assert.equal(missingRes.code, "NOT_FOUND");
    assert.equal(missingRes.message.includes(tempRoot), false);

    // 3. Read valid files of every supported format
    const validSamples = [
      ["1700000000001-aaaaaaaaaaaaaaaa.jpg", "image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0])],
      ["1700000000002-bbbbbbbbbbbbbbbb.png", "image/png", PNG_HEADER],
      ["1700000000003-cccccccccccccccc.webp", "image/webp", Buffer.from("RIFF1234WEBP")],
      ["1700000000004-dddddddddddddddd.gif", "image/gif", Buffer.from("GIF89a123456")],
    ];

    for (const [fileName, expectedMime, bytes] of validSamples) {
      await fs.writeFile(path.join(uploadDir, fileName), bytes);
      assert.equal(getUploadMimeTypeForFilename(fileName), expectedMime);

      const res = await readSafeProjectUploadFile(fileName, uploadDir);
      assert.equal(res.ok, true);
      assert.equal(res.mimeType, expectedMime);
      assert.equal(res.size, bytes.byteLength);
      assert.deepEqual(res.buffer, bytes);
    }

    // 4. Symlink escape inside uploadDir must be blocked (when OS grants symlink creation)
    const outsideSecret = path.join(outsideDir, "secret.png");
    await fs.writeFile(outsideSecret, PNG_HEADER);
    const symlinkPath = path.join(uploadDir, "1700000000005-eeeeeeeeeeeeeeee.png");
    let symlinkCreated = false;
    try {
      await fs.symlink(outsideSecret, symlinkPath, "file");
      symlinkCreated = true;
    } catch {
      symlinkCreated = false;
    }
    if (symlinkCreated) {
      const escapeRes = await readSafeProjectUploadFile("1700000000005-eeeeeeeeeeeeeeee.png", uploadDir);
      assert.equal(escapeRes.ok, false);
      assert.equal(escapeRes.status, 404);
    }
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test("Task 1 - Route handler GET /uploads/projects/[filename] returns strict security headers, 400, 404, and serves existing asset read-only", async () => {
  // 1. Invalid filename -> 400 + nosniff
  const badRes = await getUploadedProjectMedia(
    new Request("http://localhost:3000/uploads/projects/evil.svg"),
    { params: Promise.resolve({ filename: "evil.svg" }) }
  );
  assert.equal(badRes.status, 400);
  assert.equal(badRes.headers.get("X-Content-Type-Options"), "nosniff");

  // 2. Non-existent valid filename -> 404 + nosniff
  const missingRes = await getUploadedProjectMedia(
    new Request("http://localhost:3000/uploads/projects/1700000000999-ffffffffffffffff.webp"),
    { params: Promise.resolve({ filename: "1700000000999-ffffffffffffffff.webp" }) }
  );
  assert.equal(missingRes.status, 404);
  assert.equal(missingRes.headers.get("X-Content-Type-Options"), "nosniff");

  // 3. Existing uploaded JPEG in public/uploads/projects (read-only verification if present)
  const existingName = "1795728837660-6898e249f6b9b498.jpg";
  const existingPath = path.join(process.cwd(), "public", "uploads", "projects", existingName);
  let exists = false;
  try {
    await fs.access(existingPath);
    exists = true;
  } catch {
    exists = false;
  }

  if (exists) {
    const okRes = await getUploadedProjectMedia(
      new Request(`http://localhost:3000/uploads/projects/${existingName}`),
      { params: Promise.resolve({ filename: existingName }) }
    );
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get("Content-Type"), "image/jpeg");
    assert.equal(okRes.headers.get("X-Content-Type-Options"), "nosniff");
    assert.equal(okRes.headers.get("Content-Security-Policy"), "default-src 'none'; sandbox");
    assert.equal(okRes.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
    const bytes = Buffer.from(await okRes.arrayBuffer());
    assert.ok(bytes.byteLength > 0);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Public Cache Revalidation
// ─────────────────────────────────────────────────────────────────────────────

test("Task 2 - buildProjectRevalidationPaths & revalidatePublicProjectPaths deduplicate and target exact locale routes", () => {
  const paths = buildProjectRevalidationPaths(["old-slug", "new-slug", "old-slug"]);
  assert.deepEqual(paths, [
    "/",
    "/en",
    "/projects",
    "/en/projects",
    "/projects/old-slug",
    "/en/projects/old-slug",
    "/projects/new-slug",
    "/en/projects/new-slug",
  ]);

  const called = [];
  revalidatePublicProjectPaths(["alpha", "alpha"], (p) => called.push(p));
  assert.deepEqual(called, [
    "/",
    "/en",
    "/projects",
    "/en/projects",
    "/projects/alpha",
    "/en/projects/alpha",
  ]);
});

test("Task 2 - Admin project routes trigger revalidation ONLY after successful mutations and cover create/update/rename/delete", async () => {
  const origValidate = authService.validateSession;
  const origCreate = adminProjectsService.createProject;
  const origGet = adminProjectsService.getProjectById;
  const origUpdate = adminProjectsService.updateProject;
  const origDelete = adminProjectsService.deleteProject;
  const origRevalidate = projectCacheRevalidator.revalidatePath;

  let revalidatedPaths = [];

  try {
    authService.validateSession = async () => ({ admin: MOCK_ADMIN, session: MOCK_SESSION });
    projectCacheRevalidator.revalidatePath = (targetPath) => {
      revalidatedPaths.push(targetPath);
    };

    // 1. Failed POST does NOT revalidate
    revalidatedPaths = [];
    adminProjectsService.createProject = async () => ({
      ok: false,
      code: "VALIDATION_ERROR",
      fieldErrors: { fa_title: "REQUIRED" },
    });
    const resCreateFail = await createProjectRoute(
      new Request("http://localhost:3000/api/admin/projects", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid",
        },
        body: JSON.stringify({ slug: "bad-project" }),
      })
    );
    assert.equal(resCreateFail.status, 400);
    assert.deepEqual(revalidatedPaths, []);

    // 2. Successful POST revalidates base pages + created slug
    revalidatedPaths = [];
    adminProjectsService.createProject = async () => ({
      ok: true,
      data: { id: "p1", slug: "denj-platform" },
    });
    const resCreateOk = await createProjectRoute(
      new Request("http://localhost:3000/api/admin/projects", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid",
        },
        body: JSON.stringify({ slug: "denj-platform" }),
      })
    );
    assert.equal(resCreateOk.status, 201);
    assert.deepEqual(revalidatedPaths, [
      "/",
      "/en",
      "/projects",
      "/en/projects",
      "/projects/denj-platform",
      "/en/projects/denj-platform",
    ]);

    // 3. GET never triggers revalidation
    revalidatedPaths = [];
    adminProjectsService.getProjectById = async () => ({
      ok: true,
      data: { id: "p1", slug: "denj-platform" },
    });
    const resGet = await getProjectRoute(
      new Request("http://localhost:3000/api/admin/projects/p1", {
        headers: { Cookie: "session_id=valid" },
      }),
      { params: Promise.resolve({ id: "p1" }) }
    );
    assert.equal(resGet.status, 200);
    assert.deepEqual(revalidatedPaths, []);

    // 4. Failed PUT does NOT revalidate
    revalidatedPaths = [];
    adminProjectsService.updateProject = async () => ({
      ok: false,
      code: "SLUG_ALREADY_EXISTS",
    });
    const resPutFail = await updateProjectRoute(
      new Request("http://localhost:3000/api/admin/projects/p1", {
        method: "PUT",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid",
        },
        body: JSON.stringify({ slug: "taken" }),
      }),
      { params: Promise.resolve({ id: "p1" }) }
    );
    assert.equal(resPutFail.status, 409);
    assert.deepEqual(revalidatedPaths, []);

    // 5. Successful PUT with slug rename invalidates BOTH previousSlug and new slug without duplicates
    revalidatedPaths = [];
    adminProjectsService.updateProject = async () => ({
      ok: true,
      previousSlug: "denj-platform",
      data: { id: "p1", slug: "denj-v2" },
    });
    const resPutOk = await updateProjectRoute(
      new Request("http://localhost:3000/api/admin/projects/p1", {
        method: "PUT",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: "session_id=valid",
        },
        body: JSON.stringify({ slug: "denj-v2" }),
      }),
      { params: Promise.resolve({ id: "p1" }) }
    );
    assert.equal(resPutOk.status, 200);
    assert.deepEqual(revalidatedPaths, [
      "/",
      "/en",
      "/projects",
      "/en/projects",
      "/projects/denj-platform",
      "/en/projects/denj-platform",
      "/projects/denj-v2",
      "/en/projects/denj-v2",
    ]);

    // 6. Failed DELETE does NOT revalidate
    revalidatedPaths = [];
    adminProjectsService.deleteProject = async () => ({
      ok: false,
      code: "PROJECT_NOT_FOUND",
    });
    const resDelFail = await deleteProjectRoute(
      new Request("http://localhost:3000/api/admin/projects/p1", {
        method: "DELETE",
        headers: {
          Origin: "http://localhost:3000",
          Cookie: "session_id=valid",
        },
      }),
      { params: Promise.resolve({ id: "p1" }) }
    );
    assert.equal(resDelFail.status, 404);
    assert.deepEqual(revalidatedPaths, []);

    // 7. Successful DELETE invalidates listing pages + deleted slug detail paths
    revalidatedPaths = [];
    adminProjectsService.deleteProject = async () => ({
      ok: true,
      data: { id: "p1", slug: "denj-v2" },
    });
    const resDelOk = await deleteProjectRoute(
      new Request("http://localhost:3000/api/admin/projects/p1", {
        method: "DELETE",
        headers: {
          Origin: "http://localhost:3000",
          Cookie: "session_id=valid",
        },
      }),
      { params: Promise.resolve({ id: "p1" }) }
    );
    assert.equal(resDelOk.status, 200);
    assert.deepEqual(revalidatedPaths, [
      "/",
      "/en",
      "/projects",
      "/en/projects",
      "/projects/denj-v2",
      "/en/projects/denj-v2",
    ]);
  } finally {
    authService.validateSession = origValidate;
    adminProjectsService.createProject = origCreate;
    adminProjectsService.getProjectById = origGet;
    adminProjectsService.updateProject = origUpdate;
    adminProjectsService.deleteProject = origDelete;
    projectCacheRevalidator.revalidatePath = origRevalidate;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 3A. Legacy featuredImageUrl Authoritative Validation
// ─────────────────────────────────────────────────────────────────────────────

test("Task 3A - validateFeaturedImageUrl & service/form validation accept valid external/local URLs and reject unsafe URLs", async () => {
  // Valid cases
  assert.deepEqual(validateFeaturedImageUrl(null), { valid: true, url: null });
  assert.deepEqual(validateFeaturedImageUrl(""), { valid: true, url: null });
  assert.deepEqual(validateFeaturedImageUrl("   "), { valid: true, url: null });
  assert.deepEqual(validateFeaturedImageUrl("https://cdn.example.com/images/cover.webp"), {
    valid: true,
    url: "https://cdn.example.com/images/cover.webp",
  });
  assert.deepEqual(validateFeaturedImageUrl("http://localhost:3000/uploads/projects/demo.jpg"), {
    valid: true,
    url: "http://localhost:3000/uploads/projects/demo.jpg",
  });
  assert.deepEqual(validateFeaturedImageUrl("/uploads/projects/123-abcdef.webp"), {
    valid: true,
    url: "/uploads/projects/123-abcdef.webp",
  });
  assert.deepEqual(validateFeaturedImageUrl("/images/projects/cover.png"), {
    valid: true,
    url: "/images/projects/cover.png",
  });
  assert.deepEqual(validateFeaturedImageUrl("/media/hero.webp"), {
    valid: true,
    url: "/media/hero.webp",
  });

  // Invalid / unsafe cases
  const badUrls = [
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "data:image/svg+xml,<svg/>",
    "file:///etc/passwd",
    "ftp://files.example.com/cover.png",
    "https://admin:secret@example.com/cover.png",
    "//evil.com/cover.png",
    "/uploads//double-slash.png",
    "/uploads/../secret.png",
    "/uploads/%2e%2e/secret.png",
    "/uploads/",
    "/etc/passwd",
    "/admin/projects",
    "C:\\Users\\admin\\banner.png",
    "https://example.com/../secret.png",
    "https://com/image.png",
    12345,
  ];

  for (const bad of badUrls) {
    assert.equal(validateFeaturedImageUrl(bad).valid, false, `Expected reject for ${String(bad)}`);
    if (typeof bad === "string") {
      assert.equal(validateFormMediaUrl(bad).valid, false, `Expected client reject for ${bad}`);
    }
  }

  // Client create/edit form validation checks
  const createInvalid = validateProjectCreateForm({
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "valid-project",
    faTitle: "عنوان",
    faShortDescription: "توضیح",
    featuredImageUrl: "javascript:alert(1)",
  });
  assert.equal(createInvalid.isValid, false);
  assert.ok(createInvalid.errors.featuredImageUrl);

  const createValidLocal = validateProjectCreateForm({
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "valid-project",
    faTitle: "عنوان",
    faShortDescription: "توضیح",
    featuredImageUrl: "/uploads/projects/test.png",
  });
  assert.equal(createValidLocal.isValid, true);

  // Edit form rejects changed unsafe URL, but preserves compatibility if untouched legacy field exists
  const editChangedUnsafe = validateProjectEditForm(
    {
      ...DEFAULT_CREATE_FORM_STATE,
      slug: "valid-project",
      faTitle: "عنوان",
      faShortDescription: "توضیح",
      featuredImageUrl: "file:///etc/passwd",
    },
    {
      ...DEFAULT_CREATE_FORM_STATE,
      slug: "valid-project",
      faTitle: "عنوان",
      faShortDescription: "توضیح",
      featuredImageUrl: "",
    }
  );
  assert.equal(editChangedUnsafe.isValid, false);
  assert.ok(editChangedUnsafe.errors.featuredImageUrl);

  const editUntouchedLegacy = validateProjectEditForm(
    {
      ...DEFAULT_CREATE_FORM_STATE,
      slug: "valid-project",
      faTitle: "عنوان جدید",
      faShortDescription: "توضیح",
      featuredImageUrl: "C:\\legacy\\cover.jpg",
    },
    {
      ...DEFAULT_CREATE_FORM_STATE,
      slug: "valid-project",
      faTitle: "عنوان",
      faShortDescription: "توضیح",
      featuredImageUrl: "C:\\legacy\\cover.jpg",
    }
  );
  assert.equal(editUntouchedLegacy.isValid, true);

  const mapped = mapServerErrorsToForm({
    error: "VALIDATION_ERROR",
    fieldErrors: { featuredImageUrl: "INVALID_PROTOCOL" },
  });
  assert.ok(mapped.fieldErrors.featuredImageUrl);

  // Authoritative server service validation rejects unsafe URL on both createProject and updateProject
  const originals = {
    findProjectBySlug: adminProjectsRepository.findProjectBySlug,
    findEnabledLanguages: adminProjectsRepository.findEnabledLanguages,
    findProjectById: adminProjectsRepository.findProjectById,
  };
  try {
    adminProjectsRepository.findProjectBySlug = async () => null;
    adminProjectsRepository.findEnabledLanguages = async () => [{ id: "l_fa", code: "fa" }];
    adminProjectsRepository.findProjectById = async (id) => ({
      id,
      slug: "denj-menu",
      categoryId: null,
      featuredImageAssetId: null,
      featuredImageUrl: null,
      demoUrl: null,
      githubUrl: null,
      isFeatured: false,
      displayOrder: 0,
      startDate: null,
      endDate: null,
      translations: [],
      technologies: [],
    });

    const createRejected = await adminProjectsService.createProject(
      {
        slug: "denj-menu",
        featuredImageUrl: "javascript:alert(1)",
        translations: [{ languageCode: "fa", title: "دنج", shortDescription: "توضیح" }],
      },
      { adminId: "admin_1" }
    );
    assert.equal(createRejected.ok, false);
    assert.equal(createRejected.code, "VALIDATION_ERROR");
    assert.ok(createRejected.fieldErrors.featuredImageUrl);

    const updateRejected = await adminProjectsService.updateProject(
      "proj_1",
      { featuredImageUrl: "//evil.com/banner.jpg" },
      { adminId: "admin_1" }
    );
    assert.equal(updateRejected.ok, false);
    assert.equal(updateRejected.code, "VALIDATION_ERROR");
    assert.ok(updateRejected.fieldErrors.featuredImageUrl);
  } finally {
    Object.assign(adminProjectsRepository, originals);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 3B. Streaming Multipart Hard Body Limit (Missing/Spoofed Content-Length)
// ─────────────────────────────────────────────────────────────────────────────

test("Task 3B - readBoundedMultipartFormData aborts oversized chunked streams without Content-Length before FormData parsing", async () => {
  let chunksPulled = 0;

  const hugeChunkedStream = new ReadableStream({
    pull(controller) {
      chunksPulled += 1;
      controller.enqueue(new Uint8Array(64 * 1024));
    },
  });

  // Construct Request with chunked body and NO Content-Length header
  const chunkedRequest = new Request("http://localhost:3000/api/admin/media/upload", {
    method: "POST",
    headers: {
      "content-type": "multipart/form-data; boundary=----boundary123",
    },
    body: hugeChunkedStream,
    duplex: "half",
  });
  assert.equal(chunkedRequest.headers.get("content-length"), null);

  // Use small custom maxBytes to test overflow stopping early without allocating 10 MB
  const boundedRes = await readBoundedMultipartFormData(chunkedRequest, {
    maxBytes: 128 * 1024,
  });
  assert.equal(boundedRes.ok, false);
  assert.equal(boundedRes.status, 413);
  assert.equal(boundedRes.error, "PAYLOAD_TOO_LARGE");
  assert.equal(boundedRes.headers?.Connection, "close");
  assert.ok(chunksPulled <= 4, `Expected stream reading to abort early, pulled ${chunksPulled} chunks`);
});

test("Task 3B - POST /api/admin/media/upload enforces streaming > 10 MB limit without Content-Length and accepts valid upload", async () => {
  const origValidate = authService.validateSession;
  const origUpload = adminMediaService.uploadMediaImage;

  try {
    authService.validateSession = async () => ({ admin: MOCK_ADMIN, session: MOCK_SESSION });

    // 1. Chunked stream exceeding MAX_MULTIPART_BODY_BYTES (> 10.25 MB) with NO Content-Length header
    const chunkBytes = 1024 * 1024; // 1 MB per pull
    let sentBytes = 0;
    const oversizedChunkedStream = new ReadableStream({
      pull(controller) {
        if (sentBytes > MAX_MULTIPART_BODY_BYTES + chunkBytes) {
          controller.close();
          return;
        }
        sentBytes += chunkBytes;
        controller.enqueue(new Uint8Array(chunkBytes));
      },
    });

    const reqOversizedChunked = new Request("http://localhost:3000/api/admin/media/upload", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        Cookie: "session_id=valid",
        "content-type": "multipart/form-data; boundary=----TestBoundary",
      },
      body: oversizedChunkedStream,
      duplex: "half",
    });

    const resOversized = await uploadMediaRoute(reqOversizedChunked);
    assert.equal(resOversized.status, 413);
    const bodyOversized = await resOversized.json();
    assert.equal(bodyOversized.error, "PAYLOAD_TOO_LARGE");

    // 2. Spoofed small Content-Length header on huge stream is still rejected with 413
    const spoofedStream = new ReadableStream({
      pull(controller) {
        controller.enqueue(new Uint8Array(chunkBytes));
      },
    });
    const reqSpoofedHeader = new Request("http://localhost:3000/api/admin/media/upload", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        Cookie: "session_id=valid",
        "content-type": "multipart/form-data; boundary=----TestBoundary",
        "content-length": "512",
      },
      body: spoofedStream,
      duplex: "half",
    });
    const resSpoofed = await uploadMediaRoute(reqSpoofedHeader);
    assert.equal(resSpoofed.status, 413);

    // 3. Valid multipart FormData upload succeeds through bounded parser
    let capturedSize = null;
    adminMediaService.uploadMediaImage = async ({ buffer, originalName }) => {
      capturedSize = buffer.byteLength;
      return {
        ok: true,
        data: { id: "m_ok", fileUrl: "/uploads/projects/1700000000000-0123456789abcdef.png", originalName },
      };
    };

    const formData = new FormData();
    formData.append("file", new Blob([PNG_HEADER], { type: "image/png" }), "cover.png");
    const reqValid = new Request("http://localhost:3000/api/admin/media/upload", {
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        Cookie: "session_id=valid",
      },
      body: formData,
    });
    const resValid = await uploadMediaRoute(reqValid);
    assert.equal(resValid.status, 201);
    assert.equal(capturedSize, PNG_HEADER.byteLength);
    assert.equal(MAX_UPLOAD_IMAGE_BYTES, 10 * 1024 * 1024);
  } finally {
    authService.validateSession = origValidate;
    adminMediaService.uploadMediaImage = origUpload;
  }
});
