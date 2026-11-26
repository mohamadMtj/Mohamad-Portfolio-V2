import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  MAX_UPLOAD_IMAGE_BYTES,
  detectImageFormat,
  sanitizeOriginalFilename,
  generateSafeUploadFilename,
  resolveSafeUploadTarget,
} from "../src/modules/media/media.upload.js";
import { adminMediaRepository } from "../src/modules/media/admin.media.repository.js";
import { adminMediaService } from "../src/modules/media/admin.media.service.js";
import { adminProjectsRepository } from "../src/modules/projects/admin.projects.repository.js";
import { adminProjectsService } from "../src/modules/projects/admin.projects.service.js";
import {
  DEFAULT_CREATE_FORM_STATE,
  buildProjectCreatePayload,
  formatProjectForEditForm,
  isFormDirty,
  buildProjectUpdatePayload,
} from "../src/components/admin/projects/projectFormUtils.js";

// Valid minimal image magic-byte headers
const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const JPEG_HEADER = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const WEBP_HEADER = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x24, 0, 0, 0]), Buffer.from("WEBP")]);
const GIF_HEADER = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(6)]);

test("media.upload - detects magic-byte image signatures and blocks invalid/spoofed files", () => {
  assert.deepEqual(detectImageFormat(PNG_HEADER), { mimeType: "image/png", extension: "png" });
  assert.deepEqual(detectImageFormat(JPEG_HEADER), { mimeType: "image/jpeg", extension: "jpg" });
  assert.deepEqual(detectImageFormat(WEBP_HEADER), { mimeType: "image/webp", extension: "webp" });
  assert.deepEqual(detectImageFormat(GIF_HEADER), { mimeType: "image/gif", extension: "gif" });

  // Spoofed/executable/SVG/short buffers rejected
  assert.equal(detectImageFormat(Buffer.from("<svg><script>alert(1)</script></svg>")), null);
  assert.equal(detectImageFormat(Buffer.from("#!/bin/sh\nrm -rf /")), null);
  assert.equal(detectImageFormat(Buffer.from("MZ\x90\x00\x03\x00\x00\x00")), null);
  assert.equal(detectImageFormat(Buffer.from("short")), null);
});

test("media.upload - prevents path traversal and enforces safe generated filenames", () => {
  const safeName = generateSafeUploadFilename("png");
  assert.match(safeName, /^[0-9]+-[a-f0-9]{16}\.png$/);

  const sanitized = sanitizeOriginalFilename("../../../etc/passwd\nevil.jpg");
  assert.equal(sanitized.includes(".."), false);
  assert.equal(sanitized.includes("/"), false);

  const baseDir = path.resolve(process.cwd(), "public", "uploads", "projects");
  const resolved = resolveSafeUploadTarget(safeName, baseDir);
  assert.ok(resolved.startsWith(baseDir + path.sep));
  assert.throws(() => resolveSafeUploadTarget("../../evil.png", baseDir), /INVALID_GENERATED_FILENAME/);
});

test("adminMediaService.uploadMediaImage - successful upload registers MediaAsset and rejects unauthorized/invalid/oversized", async () => {
  const origRunInTx = adminMediaRepository.runInTransaction;
  const origCreateMedia = adminMediaRepository.createMedia;
  const origCreateLog = adminMediaRepository.createActivityLog;

  let writtenPath = null;
  let unlinkedPath = null;
  let savedRecord = null;

  adminMediaRepository.runInTransaction = async (fn) => fn({});
  adminMediaRepository.createMedia = async (data) => {
    savedRecord = { id: "media_upload_1", ...data };
    return savedRecord;
  };
  adminMediaRepository.createActivityLog = async () => ({});

  try {
    // 1. Unauthorized upload rejected
    const unauth = await adminMediaService.uploadMediaImage(
      { buffer: PNG_HEADER, originalName: "cover.png", declaredMimeType: "image/png" },
      { adminId: null }
    );
    assert.equal(unauth.ok, false);
    assert.equal(unauth.code, "UNAUTHORIZED");

    // 2. Oversized file rejected (> 10 MB)
    const oversizedBuf = Buffer.alloc(MAX_UPLOAD_IMAGE_BYTES + 1, 0xff);
    const oversized = await adminMediaService.uploadMediaImage(
      { buffer: oversizedBuf, originalName: "huge.jpg", declaredMimeType: "image/jpeg" },
      { adminId: "admin_1" }
    );
    assert.equal(oversized.ok, false);
    assert.equal(oversized.code, "PAYLOAD_TOO_LARGE");

    // 3. Invalid file type / spoofed extension rejected
    const invalidType = await adminMediaService.uploadMediaImage(
      { buffer: Buffer.from("<html onclick=alert(1)>not-an-image"), originalName: "fake.png", declaredMimeType: "image/png" },
      { adminId: "admin_1" }
    );
    assert.equal(invalidType.ok, false);
    assert.equal(invalidType.code, "VALIDATION_ERROR");

    // 4. MIME mismatch rejected
    const mismatch = await adminMediaService.uploadMediaImage(
      { buffer: PNG_HEADER, originalName: "fake.jpg", declaredMimeType: "image/jpeg" },
      { adminId: "admin_1" }
    );
    assert.equal(mismatch.ok, false);
    assert.equal(mismatch.code, "VALIDATION_ERROR");

    // 5. Valid upload writes safe file and registers MediaAsset
    const okRes = await adminMediaService.uploadMediaImage(
      { buffer: WEBP_HEADER, originalName: "C:\\fakepath\\denj-cover.webp", declaredMimeType: "image/webp", altText: "Denj Cover" },
      { adminId: "admin_1", ipAddress: "127.0.0.1" },
      {
        uploadDir: path.resolve(process.cwd(), "public", "uploads", "projects"),
        writeFile: async (dest) => {
          writtenPath = dest;
        },
        removeFile: async (dest) => {
          unlinkedPath = dest;
        },
      }
    );
    assert.equal(okRes.ok, true);
    assert.equal(okRes.data.id, "media_upload_1");
    assert.equal(okRes.data.mimeType, "image/webp");
    assert.equal(okRes.data.originalName, "denj-cover.webp");
    assert.match(okRes.data.fileUrl, /^\/uploads\/projects\/[0-9]+-[a-f0-9]{16}\.webp$/);
    assert.ok(writtenPath);
    assert.equal(unlinkedPath, null);
  } finally {
    adminMediaRepository.runInTransaction = origRunInTx;
    adminMediaRepository.createMedia = origCreateMedia;
    adminMediaRepository.createActivityLog = origCreateLog;
  }
});

test("API /api/admin/media/upload enforces Admin auth, same-origin CSRF, and size/content-type guards", () => {
  const routeSrc = fs.readFileSync(
    path.join(process.cwd(), "src/app/api/admin/media/upload/route.js"),
    "utf8"
  );
  assert.ok(routeSrc.includes("authenticateAdminRequest(request)"));
  assert.ok(routeSrc.includes("enforceSameOrigin(request)"));
  assert.ok(routeSrc.includes("multipart/form-data"));
  assert.ok(routeSrc.includes("MAX_UPLOAD_IMAGE_BYTES"));
});

test("projectFormUtils & adminProjectsService - cover image selection, replacement, persistence, and safe removal", async () => {
  // 1. Form state tracks featuredImageAssetId + featuredImageAsset
  assert.equal(DEFAULT_CREATE_FORM_STATE.featuredImageAssetId, null);
  const createPayload = buildProjectCreatePayload({
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "denj-menu",
    faTitle: "دنج",
    faShortDescription: "توضیح",
    featuredImageAssetId: "media_1",
  });
  assert.equal(createPayload.featuredImageAssetId, "media_1");

  // 2. Edit form hydrates existing MediaAsset association, detects replace & removal
  const loaded = formatProjectForEditForm({
    slug: "denj-menu",
    featuredImageAssetId: "media_1",
    featuredImageAsset: { id: "media_1", fileUrl: "/uploads/projects/one.webp", altText: "One" },
    translations: [{ language: { code: "fa" }, title: "دنج", shortDescription: "توضیح", status: "PUBLISHED" }],
  });
  assert.equal(loaded.featuredImageAssetId, "media_1");
  assert.equal(loaded.featuredImageAsset.fileUrl, "/uploads/projects/one.webp");

  const replacedForm = {
    ...loaded,
    featuredImageAssetId: "media_2",
    featuredImageAsset: { id: "media_2", fileUrl: "/uploads/projects/two.webp" },
  };
  assert.equal(isFormDirty(replacedForm, loaded), true);
  assert.equal(buildProjectUpdatePayload(replacedForm, loaded).featuredImageAssetId, "media_2");

  const removedForm = { ...loaded, featuredImageAssetId: null, featuredImageAsset: null, featuredImageUrl: "" };
  assert.equal(isFormDirty(removedForm, loaded), true);
  assert.equal(buildProjectUpdatePayload(removedForm, loaded).featuredImageAssetId, null);

  // 3. Service validates featuredImageAssetId and updates association without deleting MediaAsset
  const originals = {
    findProjectById: adminProjectsRepository.findProjectById,
    findMediaAssetById: adminProjectsRepository.findMediaAssetById,
    findEnabledLanguages: adminProjectsRepository.findEnabledLanguages,
    updateProject: adminProjectsRepository.updateProject,
    createActivityLog: adminProjectsRepository.createActivityLog,
    runInTransaction: adminProjectsRepository.runInTransaction,
  };
  let savedUpdateData = null;

  adminProjectsRepository.findEnabledLanguages = async () => [{ id: "l_fa", code: "fa" }];
  adminProjectsRepository.findProjectById = async () => ({
    id: "proj_1",
    slug: "denj-menu",
    categoryId: null,
    featuredImageAssetId: "media_1",
    featuredImageUrl: null,
    demoUrl: null,
    githubUrl: null,
    isFeatured: true,
    displayOrder: 0,
    startDate: null,
    endDate: null,
    translations: [],
    technologies: [],
  });
  adminProjectsRepository.findMediaAssetById = async (id) =>
    id === "media_2" ? { id: "media_2", mimeType: "image/webp", fileUrl: "/uploads/projects/two.webp" } : null;
  adminProjectsRepository.runInTransaction = async (fn) => fn({});
  adminProjectsRepository.createActivityLog = async () => ({});
  adminProjectsRepository.updateProject = async (id, data) => {
    savedUpdateData = data;
    return { id, ...data };
  };

  try {
    // Reject non-existent media asset ID
    const badAssoc = await adminProjectsService.updateProject(
      "proj_1",
      { featuredImageAssetId: "missing_media" },
      { adminId: "admin_1" }
    );
    assert.equal(badAssoc.ok, false);
    assert.equal(badAssoc.fieldErrors.featuredImageAssetId, "MEDIA_ASSET_NOT_FOUND");

    // Replace cover asset cleanly
    const replaceRes = await adminProjectsService.updateProject(
      "proj_1",
      { featuredImageAssetId: "media_2" },
      { adminId: "admin_1" }
    );
    assert.equal(replaceRes.ok, true);
    assert.equal(savedUpdateData.featuredImageAssetId, "media_2");

    // Remove association cleanly (null) without touching MediaAsset
    const removeRes = await adminProjectsService.updateProject(
      "proj_1",
      { featuredImageAssetId: null, featuredImageUrl: null },
      { adminId: "admin_1" }
    );
    assert.equal(removeRes.ok, true);
    assert.equal(savedUpdateData.featuredImageAssetId, null);
    assert.equal(savedUpdateData.featuredImageUrl, null);
  } finally {
    Object.assign(adminProjectsRepository, originals);
  }
});

test("Public rendering components handle assigned coverImage, detail image, and missing cover fallback safely", () => {
  const featuredSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/FeaturedProjectsSection.js"),
    "utf8"
  );
  const gridSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/projects/ProjectsGrid.js"),
    "utf8"
  );
  const detailSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/projects/ProjectDetailView.js"),
    "utf8"
  );

  assert.ok(featuredSrc.includes("project.coverImage?.url"));
  assert.ok(featuredSrc.includes("object-cover"));
  assert.ok(gridSrc.includes("project.coverImage?.url"));
  assert.ok(gridSrc.includes("object-cover"));
  assert.ok(detailSrc.includes("project.coverImage?.url"));
  assert.ok(detailSrc.includes("object-cover"));
});
