import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  formatDateForInput,
  formatProjectForEditForm,
  isFormDirty,
  validateProjectEditForm,
  buildProjectUpdatePayload,
  mapServerErrorsToForm,
  isValidSlug,
  validateFormUrl,
  validateFormDateRange,
} from "../src/components/admin/projects/projectFormUtils.js";

// Mock Project fixtures
const MOCK_PROJECT_DUAL_LANG = {
  id: "proj_dual_123",
  slug: "portfolio-redesign",
  categoryId: "cat_web_apps",
  featuredImageAssetId: "asset_cover_001",
  featuredImageUrl: "https://example.com/cover.webp",
  demoUrl: "https://example.com/demo",
  githubUrl: "https://github.com/mohamad/repo",
  isFeatured: true,
  displayOrder: 3,
  startDate: "2026-01-15T00:00:00.000Z",
  endDate: "2026-06-30T00:00:00.000Z",
  category: {
    id: "cat_web_apps",
    slug: "web-apps",
    translations: [{ name: "برنامه‌های وب", language: { code: "fa" } }],
  },
  translations: [
    {
      id: "trans_fa_1",
      languageId: "lang_fa",
      title: "طراحی مجدد پورتفولیو",
      shortDescription: "توضیح کوتاه به زبان فارسی",
      fullContent: "## محتوای کامل مارک‌داون فارسی",
      status: "PUBLISHED",
      language: { id: "lang_fa", code: "fa", name: "Persian", direction: "RTL" },
    },
    {
      id: "trans_en_1",
      languageId: "lang_en",
      title: "Portfolio Redesign",
      shortDescription: "Short English description",
      fullContent: "## Full English markdown",
      status: "DRAFT",
      language: { id: "lang_en", code: "en", name: "English", direction: "LTR" },
    },
  ],
  technologies: [
    {
      id: "pt_1",
      technologyId: "tech_nextjs",
      technology: { id: "tech_nextjs", name: "Next.js", slug: "nextjs" },
    },
    {
      id: "pt_2",
      technologyId: "tech_tailwind",
      technology: { id: "tech_tailwind", name: "Tailwind CSS", slug: "tailwind" },
    },
  ],
};

const MOCK_PROJECT_PERSIAN_ONLY = {
  id: "proj_fa_only_456",
  slug: "backend-microservice",
  categoryId: null,
  featuredImageAssetId: null,
  featuredImageUrl: null,
  demoUrl: null,
  githubUrl: null,
  isFeatured: false,
  displayOrder: 0,
  startDate: null,
  endDate: null,
  translations: [
    {
      id: "trans_fa_2",
      languageId: "lang_fa",
      title: "میکروسرویس احراز هویت",
      shortDescription: "سرویس توزیع‌شده با کارایی بالا",
      fullContent: null,
      status: "PUBLISHED",
      language: { id: "lang_fa", code: "fa" },
    },
  ],
  technologies: [],
};

// ── 1. Initial Data Hydration Tests ──────────────────────────────────────────
test("admin.projects.edit.ui - Initial Data Hydration: core fields and date formatting", () => {
  const formatted = formatProjectForEditForm(MOCK_PROJECT_DUAL_LANG);

  assert.equal(formatted.slug, "portfolio-redesign");
  assert.equal(formatted.categoryId, "cat_web_apps");
  assert.equal(formatted.isFeatured, true);
  assert.equal(formatted.displayOrder, "3");
  assert.equal(formatted.demoUrl, "https://example.com/demo");
  assert.equal(formatted.githubUrl, "https://github.com/mohamad/repo");
  assert.equal(formatted.featuredImageUrl, "https://example.com/cover.webp");
  assert.equal(formatted.featuredImageAssetId, "asset_cover_001");

  // Dates formatted from ISO to YYYY-MM-DD
  assert.equal(formatted.startDate, "2026-01-15");
  assert.equal(formatted.endDate, "2026-06-30");
  assert.equal(formatDateForInput(null), "");
  assert.equal(formatDateForInput("invalid-date"), "");

  // Technologies extracted
  assert.deepEqual(formatted.technologyIds, ["tech_nextjs", "tech_tailwind"]);

  // Persian translation hydrated
  assert.equal(formatted.faTitle, "طراحی مجدد پورتفولیو");
  assert.equal(formatted.faShortDescription, "توضیح کوتاه به زبان فارسی");
  assert.equal(formatted.faFullContent, "## محتوای کامل مارک‌داون فارسی");
  assert.equal(formatted.faStatus, "PUBLISHED");

  // English translation hydrated
  assert.equal(formatted.isEnglishEnabled, true);
  assert.equal(formatted.enTitle, "Portfolio Redesign");
  assert.equal(formatted.enShortDescription, "Short English description");
  assert.equal(formatted.enFullContent, "## Full English markdown");
  assert.equal(formatted.enStatus, "DRAFT");
});

test("admin.projects.edit.ui - Initial Data Hydration: missing English translation & nullables", () => {
  const formatted = formatProjectForEditForm(MOCK_PROJECT_PERSIAN_ONLY);

  assert.equal(formatted.slug, "backend-microservice");
  assert.equal(formatted.categoryId, "");
  assert.equal(formatted.isFeatured, false);
  assert.equal(formatted.displayOrder, "0");
  assert.equal(formatted.demoUrl, "");
  assert.equal(formatted.githubUrl, "");
  assert.equal(formatted.featuredImageUrl, "");
  assert.equal(formatted.featuredImageAssetId, null);
  assert.equal(formatted.startDate, "");
  assert.equal(formatted.endDate, "");
  assert.deepEqual(formatted.technologyIds, []);

  // Persian translation populated
  assert.equal(formatted.faTitle, "میکروسرویس احراز هویت");
  assert.equal(formatted.faShortDescription, "سرویس توزیع‌شده با کارایی بالا");
  assert.equal(formatted.faFullContent, "");
  assert.equal(formatted.faStatus, "PUBLISHED");

  // English translation disabled & empty defaults
  assert.equal(formatted.isEnglishEnabled, false);
  assert.equal(formatted.enTitle, "");
  assert.equal(formatted.enShortDescription, "");
  assert.equal(formatted.enFullContent, "");
  assert.equal(formatted.enStatus, "DRAFT");

  // Graceful handling of null/empty inputs
  const emptyFormatted = formatProjectForEditForm(null);
  assert.equal(emptyFormatted.slug, "");
  assert.equal(emptyFormatted.isEnglishEnabled, false);
});

// ── 2. Dirty State Tracking Tests ────────────────────────────────────────────
test("admin.projects.edit.ui - Dirty State Tracking: detects changes across all field types", () => {
  const initial = formatProjectForEditForm(MOCK_PROJECT_DUAL_LANG);

  // Pristine state is not dirty
  assert.equal(isFormDirty(initial, initial), false);

  // Core field modifications
  assert.equal(isFormDirty({ ...initial, slug: "new-slug" }, initial), true);
  assert.equal(isFormDirty({ ...initial, categoryId: "cat_new" }, initial), true);
  assert.equal(isFormDirty({ ...initial, isFeatured: false }, initial), true, "Boolean false must be dirty");
  assert.equal(isFormDirty({ ...initial, displayOrder: "0" }, initial), true, "Zero displayOrder must be dirty");
  assert.equal(isFormDirty({ ...initial, demoUrl: "https://new-demo.com" }, initial), true);
  assert.equal(isFormDirty({ ...initial, startDate: "2026-02-01" }, initial), true);

  // Technologies modification
  assert.equal(isFormDirty({ ...initial, technologyIds: ["tech_nextjs"] }, initial), true);
  assert.equal(isFormDirty({ ...initial, technologyIds: [] }, initial), true, "Empty tech array must be dirty");
  assert.equal(isFormDirty({ ...initial, technologyIds: ["tech_tailwind", "tech_nextjs"] }, initial), false, "Reordered set is not dirty");

  // Persian translation modifications
  assert.equal(isFormDirty({ ...initial, faTitle: "عنوان جدید" }, initial), true);
  assert.equal(isFormDirty({ ...initial, faStatus: "ARCHIVED" }, initial), true);

  // English translation modifications
  assert.equal(isFormDirty({ ...initial, enTitle: "New English Title" }, initial), true);
  assert.equal(isFormDirty({ ...initial, enStatus: "PUBLISHED" }, initial), true);
  assert.equal(isFormDirty({ ...initial, isEnglishEnabled: false }, initial), true);
});

// ── 3. Partial Update Semantics & Payload Generation ─────────────────────────
test("admin.projects.edit.ui - Partial Update: omitted unchanged fields & null clearing", () => {
  const initial = formatProjectForEditForm(MOCK_PROJECT_DUAL_LANG);

  // 1. Changing only category and demoUrl
  const edited1 = {
    ...initial,
    categoryId: "cat_mobile",
    demoUrl: "", // Explicitly cleared
  };
  const payload1 = buildProjectUpdatePayload(edited1, initial);

  assert.equal(payload1.categoryId, "cat_mobile");
  assert.equal(payload1.demoUrl, null, "Cleared demoUrl must be sent as null");
  assert.equal(payload1.slug, undefined, "Unchanged slug must be omitted");
  assert.equal(payload1.isFeatured, undefined, "Unchanged isFeatured must be omitted");
  assert.equal(payload1.displayOrder, undefined, "Unchanged displayOrder must be omitted");
  assert.equal(payload1.technologyIds, undefined, "Unchanged technologyIds must be omitted");
  assert.equal(payload1.translations, undefined, "Unchanged translations must be omitted");

  // 2. Boolean change to false and numeric change to 0
  const edited2 = {
    ...initial,
    isFeatured: false,
    displayOrder: "0",
  };
  const payload2 = buildProjectUpdatePayload(edited2, initial);
  assert.equal(payload2.isFeatured, false, "Boolean false must be explicitly sent");
  assert.equal(payload2.displayOrder, 0, "Numeric 0 must be explicitly sent");

  // 3. Clearing all technologies
  const edited3 = {
    ...initial,
    technologyIds: [],
  };
  const payload3 = buildProjectUpdatePayload(edited3, initial);
  assert.deepEqual(payload3.technologyIds, [], "Empty technology array must be sent as []");

  // 4. Clearing dates to null
  const edited4 = {
    ...initial,
    startDate: "",
    endDate: "",
  };
  const payload4 = buildProjectUpdatePayload(edited4, initial);
  assert.equal(payload4.startDate, null);
  assert.equal(payload4.endDate, null);
});

// ── 4. Translation Preservation Rules ────────────────────────────────────────
test("admin.projects.edit.ui - Translation Preservation: Persian-only & English-only updates", () => {
  const initial = formatProjectForEditForm(MOCK_PROJECT_DUAL_LANG);

  // 1. Updating ONLY Persian fields
  const editedFa = {
    ...initial,
    faTitle: "عنوان ویرایش شده فارسی",
    faStatus: "ARCHIVED",
  };
  const payloadFa = buildProjectUpdatePayload(editedFa, initial);

  assert.ok(payloadFa.translations, "Translations object must be present");
  assert.ok(payloadFa.translations.fa, "Persian translation must be included");
  assert.equal(payloadFa.translations.fa.title, "عنوان ویرایش شده فارسی");
  assert.equal(payloadFa.translations.fa.status, "ARCHIVED");
  assert.equal(payloadFa.translations.en, undefined, "Untouched English must be omitted to prevent overwrite");

  // 2. Updating ONLY English fields
  const editedEn = {
    ...initial,
    enTitle: "Updated English Title",
    enStatus: "PUBLISHED",
  };
  const payloadEn = buildProjectUpdatePayload(editedEn, initial);

  assert.ok(payloadEn.translations, "Translations object must be present");
  assert.ok(payloadEn.translations.en, "English translation must be included");
  assert.equal(payloadEn.translations.en.title, "Updated English Title");
  assert.equal(payloadEn.translations.en.status, "PUBLISHED");
  assert.equal(payloadEn.translations.fa, undefined, "Untouched Persian must be omitted to prevent overwrite");

  // 3. Independent publication status change
  const editedStatusOnly = {
    ...initial,
    faStatus: "DRAFT", // Changed from PUBLISHED to DRAFT
  };
  const payloadStatus = buildProjectUpdatePayload(editedStatusOnly, initial);
  assert.equal(payloadStatus.translations.fa.status, "DRAFT");
  assert.equal(payloadStatus.translations.en, undefined);
});

test("admin.projects.edit.ui - Translation Preservation: adding English & collapsible preservation", () => {
  const initialFaOnly = formatProjectForEditForm(MOCK_PROJECT_PERSIAN_ONLY);

  // 1. Adding an English translation to a project that previously had none
  const addingEn = {
    ...initialFaOnly,
    isEnglishEnabled: true,
    enTitle: "Newly Added English Title",
    enShortDescription: "Newly added short description",
    enStatus: "DRAFT",
  };
  const payloadAddingEn = buildProjectUpdatePayload(addingEn, initialFaOnly);

  assert.ok(payloadAddingEn.translations.en, "New English translation must be included in payload");
  assert.equal(payloadAddingEn.translations.en.title, "Newly Added English Title");
  assert.equal(payloadAddingEn.translations.en.shortDescription, "Newly added short description");
  assert.equal(payloadAddingEn.translations.fa, undefined, "Untouched Persian must not be resent");

  // 2. Disabling or collapsing the English section NEVER deletes existing English in DB
  const initialDual = formatProjectForEditForm(MOCK_PROJECT_DUAL_LANG);
  const disablingEnSection = {
    ...initialDual,
    isEnglishEnabled: false, // User collapsed or toggled off English
  };
  const payloadDisabled = buildProjectUpdatePayload(disablingEnSection, initialDual);

  // The payload must NOT send empty strings or null for English; it simply omits English!
  assert.equal(payloadDisabled.translations, undefined, "Hiding English section must not send delete or overwrite payload");
});

// ── 5. Client Validation Tests ───────────────────────────────────────────────
test("admin.projects.edit.ui - Validation: validates slug, dates, URLs, and translation boundaries", () => {
  const initial = formatProjectForEditForm(MOCK_PROJECT_DUAL_LANG);

  // 1. Valid form passes
  assert.equal(validateProjectEditForm(initial, initial).isValid, true);

  // 2. Invalid slug format
  const badSlug = validateProjectEditForm({ ...initial, slug: "Bad_Slug!" });
  assert.equal(badSlug.isValid, false);
  assert.ok(badSlug.errors.slug);

  // 3. Invalid date range (end date before start date)
  const badDates = validateProjectEditForm({
    ...initial,
    startDate: "2026-06-01",
    endDate: "2026-01-01",
  });
  assert.equal(badDates.isValid, false);
  assert.ok(badDates.errors.endDate);

  // 4. Invalid URLs
  const badUrl = validateProjectEditForm({
    ...initial,
    demoUrl: "javascript:alert(1)",
  });
  assert.equal(badUrl.isValid, false);
  assert.ok(badUrl.errors.demoUrl);

  // 5. Missing mandatory Persian title or description
  const missingFaTitle = validateProjectEditForm({ ...initial, faTitle: "" });
  assert.equal(missingFaTitle.isValid, false);
  assert.ok(missingFaTitle.errors.faTitle);

  const missingFaDesc = validateProjectEditForm({ ...initial, faShortDescription: "   " });
  assert.equal(missingFaDesc.isValid, false);
  assert.ok(missingFaDesc.errors.faShortDescription);

  // 6. Incomplete English translation (title provided without description)
  const incompleteEn = validateProjectEditForm({
    ...initial,
    isEnglishEnabled: true,
    enTitle: "English Title",
    enShortDescription: "", // Missing
  });
  assert.equal(incompleteEn.isValid, false);
  assert.ok(incompleteEn.errors.enShortDescription);
});

// ── 6. Server Error Mapping Tests ────────────────────────────────────────────
test("admin.projects.edit.ui - Server Error Mapping: 400, 401, 403, 404, 409, 413, 415, 500", () => {
  // 1. 400 Validation Error
  const err400 = mapServerErrorsToForm({
    error: "VALIDATION_ERROR",
    fieldErrors: {
      slug: "INVALID_SLUG",
      fa_title: "TITLE_REQUIRED",
      categoryId: "CATEGORY_NOT_FOUND",
      technologyIds: "INVALID_TECHNOLOGY_IDS",
    },
  });
  assert.equal(err400.formError, "لطفاً خطاهای مشخص‌شده در فرم را اصلاح نمایید.");
  assert.ok(err400.fieldErrors.slug);
  assert.ok(err400.fieldErrors.faTitle);
  assert.ok(err400.fieldErrors.categoryId);
  assert.ok(err400.fieldErrors.technologyIds);

  // 2. 401 Unauthorized
  const err401 = mapServerErrorsToForm({ error: "UNAUTHORIZED" });
  assert.ok(err401.formError.includes("نشست کاربری شما منقضی شده است"));

  // 3. 403 CSRF Forbidden
  const err403 = mapServerErrorsToForm({ error: "FORBIDDEN", status: 403 });
  assert.ok(err403.formError.includes("CSRF"));

  // 4. 404 Project Not Found
  const err404 = mapServerErrorsToForm({ error: "NOT_FOUND", status: 404 });
  assert.ok(err404.formError.includes("پروژه مورد نظر در سیستم یافت نشد"));

  // 5. 409 Duplicate Slug Conflict
  const err409 = mapServerErrorsToForm({ error: "SLUG_ALREADY_EXISTS" });
  assert.equal(err409.formError, "نامک وارد شده تکراری است.");
  assert.ok(err409.fieldErrors.slug);

  // 6. 413 Payload Too Large (Must match Persian exact message with ZWNJ U+200C)
  const err413 = mapServerErrorsToForm({ error: "PAYLOAD_TOO_LARGE", status: 413 });
  assert.equal(
    err413.formError,
    "حجم اطلاعات ارسالی بیش از حد مجاز (۶۴ کیلوبایت) است. لطفاً محتوای پروژه را کوتاه‌تر کنید."
  );
  assert.ok(err413.formError.includes("\u200C"), "Persian message must contain U+200C zero-width non-joiner");

  // 7. 415 Unsupported Media Type
  const err415 = mapServerErrorsToForm({ error: "UNSUPPORTED_MEDIA_TYPE", status: 415 });
  assert.ok(err415.formError.includes("تنها فرمت JSON مجاز است"));

  // 8. 500 / Generic Internal Error
  const err500 = mapServerErrorsToForm({ message: "پایگاه داده موقتاً در دسترس نیست" });
  assert.equal(err500.formError, "پایگاه داده موقتاً در دسترس نیست");

  // 9. Network / null failure
  const errNetwork = mapServerErrorsToForm(null);
  assert.equal(errNetwork.formError, "خطایی در پردازش اطلاعات رخ داد.");
});

// ── 7. Server Component & List Navigation Contract Tests ────────────────────
test("admin.projects.edit.ui - Server Component Page: route param resolution and error guards", () => {
  const pageFileContent = fs.readFileSync(
    new URL("../src/app/(admin)/admin/(protected)/projects/[id]/edit/page.js", import.meta.url),
    "utf-8"
  );

  // 1. Next.js 15 async Server Component signature and async params resolution
  assert.ok(
    pageFileContent.includes("export default async function ProjectEditPage({ params })"),
    "ProjectEditPage must be an async Server Component"
  );
  assert.ok(
    pageFileContent.includes("await params"),
    "Route params must be resolved asynchronously with await params"
  );

  // 2. Concurrently fetch via service layer (Promise.all)
  assert.ok(
    pageFileContent.includes("Promise.all(["),
    "Project, categories, and technologies must be fetched concurrently with Promise.all"
  );
  assert.ok(
    pageFileContent.includes("adminProjectsService.getProjectById"),
    "Must fetch project details using adminProjectsService.getProjectById"
  );
  assert.ok(
    pageFileContent.includes("adminProjectsService.getCategories"),
    "Must fetch categories using adminProjectsService.getCategories"
  );
  assert.ok(
    pageFileContent.includes("adminProjectsService.getTechnologies"),
    "Must fetch technologies using adminProjectsService.getTechnologies"
  );

  // 3. No direct Prisma database access from React components
  assert.ok(
    !pageFileContent.includes("@prisma/client") && !pageFileContent.includes("prisma."),
    "Server Component must never access Prisma directly"
  );

  // 4. Defensive 404: notFound() used only for missing project or invalid ID
  assert.ok(
    pageFileContent.includes("notFound()"),
    "Must call notFound() when project is not found"
  );
  assert.ok(
    pageFileContent.includes('projectResult.code === "PROJECT_NOT_FOUND"'),
    "Must check for PROJECT_NOT_FOUND before calling notFound()"
  );

  // 5. Renders ProjectEditForm with serializable props
  assert.ok(
    pageFileContent.includes("<ProjectEditForm"),
    "Must render ProjectEditForm component"
  );
  assert.ok(
    pageFileContent.includes("JSON.parse(JSON.stringify("),
    "Must sanitize data to pure serializable JSON objects"
  );
});

test("admin.projects.edit.ui - List Page: Edit action CTA links to /admin/projects/${id}/edit", () => {
  const listFileContent = fs.readFileSync(
    new URL("../src/components/admin/projects/ProjectsListClient.js", import.meta.url),
    "utf-8"
  );

  assert.ok(
    listFileContent.includes("href={`/admin/projects/${project.id}/edit`}"),
    "ProjectsListClient must link table row action to /admin/projects/${project.id}/edit"
  );
  assert.ok(
    !listFileContent.includes("فرم ویرایش پروژه «${project.slug}» در فاز ۲.۱۳.۳.۳.۲ فعال خواهد شد"),
    "Placeholder info message in edit button must be replaced by active Link"
  );
});
