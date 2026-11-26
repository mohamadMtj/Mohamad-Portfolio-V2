import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  getPublicPreviewUrl,
  buildStatusUpdatePayload,
} from "../src/components/admin/projects/projectUiUtils.js";

// Helper to read source file text relative to this test file
function readSource(relativePath) {
  return fs.readFileSync(new URL(relativePath, import.meta.url), "utf-8");
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Pure Helper Unit Tests: getPublicPreviewUrl
// ─────────────────────────────────────────────────────────────────────────────

test("admin.projects.lifecycle.ui - getPublicPreviewUrl generates correct public paths when PUBLISHED", () => {
  // Persian preview path
  assert.equal(
    getPublicPreviewUrl("my-awesome-project", "fa", "PUBLISHED"),
    "/projects/my-awesome-project",
    "Persian published translation must link to /projects/{slug}"
  );

  // English preview path
  assert.equal(
    getPublicPreviewUrl("my-awesome-project", "en", "PUBLISHED"),
    "/en/projects/my-awesome-project",
    "English published translation must link to /en/projects/{slug}"
  );

  // Slugs with whitespace are trimmed
  assert.equal(
    getPublicPreviewUrl("  clean-slug  ", "fa", "PUBLISHED"),
    "/projects/clean-slug",
    "Whitespace in slug must be trimmed"
  );
});

test("admin.projects.lifecycle.ui - getPublicPreviewUrl returns null for non-published or invalid status", () => {
  // DRAFT status
  assert.equal(getPublicPreviewUrl("proj", "fa", "DRAFT"), null);
  assert.equal(getPublicPreviewUrl("proj", "en", "DRAFT"), null);

  // ARCHIVED status
  assert.equal(getPublicPreviewUrl("proj", "fa", "ARCHIVED"), null);
  assert.equal(getPublicPreviewUrl("proj", "en", "ARCHIVED"), null);

  // Missing or unknown status
  assert.equal(getPublicPreviewUrl("proj", "fa", null), null);
  assert.equal(getPublicPreviewUrl("proj", "fa", undefined), null);
  assert.equal(getPublicPreviewUrl("proj", "fa", "PENDING"), null);
  assert.equal(getPublicPreviewUrl("proj", "fa", ""), null);
});

test("admin.projects.lifecycle.ui - getPublicPreviewUrl returns null for invalid slug", () => {
  assert.equal(getPublicPreviewUrl("", "fa", "PUBLISHED"), null);
  assert.equal(getPublicPreviewUrl("   ", "fa", "PUBLISHED"), null);
  assert.equal(getPublicPreviewUrl(null, "fa", "PUBLISHED"), null);
  assert.equal(getPublicPreviewUrl(undefined, "fa", "PUBLISHED"), null);
  assert.equal(getPublicPreviewUrl(12345, "fa", "PUBLISHED"), null);
  assert.equal(getPublicPreviewUrl({}, "fa", "PUBLISHED"), null);
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Pure Helper Unit Tests: buildStatusUpdatePayload
// ─────────────────────────────────────────────────────────────────────────────

test("admin.projects.lifecycle.ui - buildStatusUpdatePayload builds minimal partial payload", () => {
  // Persian status change
  const faPayload = buildStatusUpdatePayload("fa", "PUBLISHED");
  assert.deepEqual(faPayload, {
    translations: [
      {
        languageCode: "fa",
        status: "PUBLISHED",
      },
    ],
  });

  // English status change to ARCHIVED
  const enPayload = buildStatusUpdatePayload("en", "ARCHIVED");
  assert.deepEqual(enPayload, {
    translations: [
      {
        languageCode: "en",
        status: "ARCHIVED",
      },
    ],
  });

  // Restoring status from ARCHIVED to DRAFT
  const restorePayload = buildStatusUpdatePayload("fa", "DRAFT");
  assert.deepEqual(restorePayload, {
    translations: [
      {
        languageCode: "fa",
        status: "DRAFT",
      },
    ],
  });

  // Payload strictly contains only the target translation to prevent wiping other languages
  assert.equal(faPayload.translations.length, 1);
  assert.equal(enPayload.translations.length, 1);
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. ProjectsListClient Contract & Architecture Verification
// ─────────────────────────────────────────────────────────────────────────────

test("admin.projects.lifecycle.ui - ProjectsListClient imports required lifecycle primitives", () => {
  const content = readSource("../src/components/admin/projects/ProjectsListClient.js");

  // Verify ConfirmModal import
  assert.ok(
    content.includes("ConfirmModal"),
    "ProjectsListClient must import ConfirmModal from @/components/admin/ui"
  );

  // Verify helper imports
  assert.ok(
    content.includes("getPublicPreviewUrl"),
    "ProjectsListClient must import getPublicPreviewUrl from projectUiUtils"
  );
  assert.ok(
    content.includes("buildStatusUpdatePayload"),
    "ProjectsListClient must import buildStatusUpdatePayload from projectUiUtils"
  );
});

test("admin.projects.lifecycle.ui - ProjectsListClient implements independent translation status actions", () => {
  const content = readSource("../src/components/admin/projects/ProjectsListClient.js");

  // Verify handler definition
  assert.ok(
    content.includes("handleUpdateTranslationStatus"),
    "ProjectsListClient must define handleUpdateTranslationStatus"
  );

  // Verify concurrency guard
  assert.ok(
    content.includes("updatingKey") || content.includes("updatingTranslation"),
    "Must maintain updatingKey to prevent concurrent/duplicate submissions"
  );

  // Verify PUT endpoint usage
  assert.ok(
    content.includes("fetch(`/api/admin/projects/${projectId}`") ||
      content.includes('fetch(`/api/admin/projects/${projectId}`') ||
      /fetch\([`'"]\/api\/admin\/projects\/\$\{projectId\}[`'"]/.test(content),
    "Must send PUT request to /api/admin/projects/${projectId}"
  );

  // Verify method PUT
  assert.ok(
    /method:\s*["']PUT["']/.test(content),
    "Must specify method: 'PUT'"
  );

  // Verify building payload with buildStatusUpdatePayload
  assert.ok(
    content.includes("buildStatusUpdatePayload(langCode, newStatus)"),
    "Must build request payload using buildStatusUpdatePayload"
  );

  // Verify options for DRAFT, PUBLISHED, and ARCHIVED (supporting restore)
  assert.ok(content.includes('value="DRAFT"'), "Must include DRAFT option");
  assert.ok(content.includes('value="PUBLISHED"'), "Must include PUBLISHED option");
  assert.ok(content.includes('value="ARCHIVED"'), "Must include ARCHIVED option");

  // Verify missing translation safety (renders 'ترجمه نشده' / 'Not Translated' without select)
  assert.ok(
    content.includes("ترجمه نشده"),
    "Must render 'ترجمه نشده' fallback when Persian translation does not exist"
  );
  assert.ok(
    content.includes("Not Translated"),
    "Must render 'Not Translated' fallback when English translation does not exist"
  );
});

test("admin.projects.lifecycle.ui - ProjectsListClient implements accessible public preview links", () => {
  const content = readSource("../src/components/admin/projects/ProjectsListClient.js");

  // Verify public preview links use target="_blank" and rel="noopener noreferrer"
  assert.ok(
    content.includes('target="_blank"'),
    "Preview link must have target='_blank'"
  );
  assert.ok(
    content.includes('rel="noopener noreferrer"'),
    "Preview link must have rel='noopener noreferrer'"
  );

  // Verify preview links are guarded by getPublicPreviewUrl
  assert.ok(
    content.includes("getPublicPreviewUrl(project.slug, \"fa\", faTrans.status)"),
    "Persian preview link must be guarded by getPublicPreviewUrl with 'fa'"
  );
  assert.ok(
    content.includes("getPublicPreviewUrl(project.slug, \"en\", enTrans.status)"),
    "English preview link must be guarded by getPublicPreviewUrl with 'en'"
  );

  // Verify accessible labels
  assert.ok(
    content.includes("aria-label={`مشاهده عمومی نسخه فارسی پروژه ${project.slug}`}"),
    "Persian preview link must include descriptive aria-label"
  );
  assert.ok(
    content.includes("aria-label={`مشاهده عمومی نسخه انگلیسی پروژه ${project.slug}`}"),
    "English preview link must include descriptive aria-label"
  );
});

test("admin.projects.lifecycle.ui - ProjectsListClient implements permanent delete confirmation with ConfirmModal", () => {
  const content = readSource("../src/components/admin/projects/ProjectsListClient.js");

  // Verify ConfirmModal usage and props
  assert.ok(
    content.includes("<ConfirmModal"),
    "Must render ConfirmModal component"
  );
  assert.ok(
    content.includes('title="حذف دائمی پروژه"'),
    "Modal title must be 'حذف دائمی پروژه'"
  );
  assert.ok(
    content.includes("isDanger={true}") || content.includes("isDanger"),
    "ConfirmModal must set isDanger=true"
  );

  // Verify warning copy explains permanent deletion and preservation of shared entities
  assert.ok(
    content.includes("برگشت‌پذیر نیست"),
    "Modal description must state deletion is irreversible"
  );
  assert.ok(
    content.includes("فناوری‌های سراسری") || content.includes("کتابخانه رسانه"),
    "Modal description must note preservation of shared Master Technologies / MediaAssets"
  );

  // Verify delete handler sends DELETE /api/admin/projects/{id}
  assert.ok(
    content.includes("handleConfirmDelete"),
    "Must define handleConfirmDelete"
  );
  assert.ok(
    /method:\s*["']DELETE["']/.test(content),
    "Must send DELETE request"
  );
  assert.ok(
    content.includes("fetch(`/api/admin/projects/${projectToDelete.id}`") ||
      /fetch\([`'"]\/api\/admin\/projects\/\$\{projectToDelete\.id\}[`'"]/.test(content),
    "Must send DELETE request to /api/admin/projects/${projectToDelete.id}"
  );

  // Verify no manual Origin header spoofing
  assert.ok(
    !content.includes('"Origin":') && !content.includes("'Origin':"),
    "Must rely on native same-origin request without manual Origin header"
  );

  // Verify handling page decrement if deleting last item on page > 1
  assert.ok(
    content.includes("projects.length === 1 && page > 1"),
    "Must decrement page when deleting last project on a page > 1"
  );
});

test("admin.projects.lifecycle.ui - ProjectsListClient implements dismissible and auto-dismissing feedback", () => {
  const content = readSource("../src/components/admin/projects/ProjectsListClient.js");

  // Success AlertBanner
  assert.ok(
    content.includes('variant="success"'),
    "Must render success AlertBanner"
  );

  // Auto-dismiss 5000ms timer
  assert.ok(
    /setTimeout\(\(\)\s*=>\s*\{[^}]*setSuccessMessage\(["']["']\)[^}]*\},\s*5000\)/.test(content) ||
      content.includes("5000"),
    "Must auto-dismiss success message after 5 seconds (5000ms)"
  );

  // Error AlertBanner
  assert.ok(
    content.includes('variant="error"'),
    "Must render error AlertBanner"
  );
});
