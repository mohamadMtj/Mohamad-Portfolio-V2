import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_CREATE_FORM_STATE,
  isValidSlug,
  validateFormUrl,
  validateFormDateRange,
  validateProjectCreateForm,
  buildProjectCreatePayload,
  mapServerErrorsToForm,
} from "../src/components/admin/projects/projectFormUtils.js";

test("admin.projects.create.ui - Initial form defaults", () => {
  assert.equal(DEFAULT_CREATE_FORM_STATE.slug, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.categoryId, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.isFeatured, false);
  assert.equal(DEFAULT_CREATE_FORM_STATE.displayOrder, "0");
  assert.equal(DEFAULT_CREATE_FORM_STATE.demoUrl, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.githubUrl, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.featuredImageUrl, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.startDate, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.endDate, "");
  assert.deepEqual(DEFAULT_CREATE_FORM_STATE.technologyIds, []);
  assert.equal(DEFAULT_CREATE_FORM_STATE.faTitle, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.faShortDescription, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.faFullContent, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.faStatus, "DRAFT");
  assert.equal(DEFAULT_CREATE_FORM_STATE.isEnglishEnabled, false);
  assert.equal(DEFAULT_CREATE_FORM_STATE.enTitle, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.enShortDescription, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.enFullContent, "");
  assert.equal(DEFAULT_CREATE_FORM_STATE.enStatus, "DRAFT");
});

test("admin.projects.create.ui - Slug and displayOrder validation", () => {
  // Valid slugs
  assert.equal(isValidSlug("project-alpha"), true);
  assert.equal(isValidSlug("nextjs-cms-2026"), true);
  assert.equal(isValidSlug("a-b-c"), true);

  // Invalid slugs
  assert.equal(isValidSlug(""), false);
  assert.equal(isValidSlug("ab"), false); // too short (<3)
  assert.equal(isValidSlug("Project-Alpha"), false); // uppercase
  assert.equal(isValidSlug("-leading-hyphen"), false);
  assert.equal(isValidSlug("trailing-hyphen-"), false);
  assert.equal(isValidSlug("double--hyphen"), false);
  assert.equal(isValidSlug("with spaces"), false);
  assert.equal(isValidSlug("فارسی"), false);

  // Display order validation
  const baseForm = {
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "valid-project-slug",
    faTitle: "عنوان فارسی",
    faShortDescription: "توضیحات کوتاه فارسی",
  };

  // Valid order 0 and positive integers
  assert.equal(validateProjectCreateForm({ ...baseForm, displayOrder: "0" }).isValid, true);
  assert.equal(validateProjectCreateForm({ ...baseForm, displayOrder: "15" }).isValid, true);

  // Negative integer
  const negativeRes = validateProjectCreateForm({ ...baseForm, displayOrder: "-1" });
  assert.equal(negativeRes.isValid, false);
  assert.ok(negativeRes.errors.displayOrder);

  // Non-integer float
  const floatRes = validateProjectCreateForm({ ...baseForm, displayOrder: "3.14" });
  assert.equal(floatRes.isValid, false);
  assert.ok(floatRes.errors.displayOrder);
});

test("admin.projects.create.ui - Required Persian fields", () => {
  const emptyForm = { ...DEFAULT_CREATE_FORM_STATE };
  const result = validateProjectCreateForm(emptyForm);

  assert.equal(result.isValid, false);
  assert.ok(result.errors.slug, "Missing slug must be flagged");
  assert.ok(result.errors.faTitle, "Missing Persian title must be flagged");
  assert.ok(result.errors.faShortDescription, "Missing Persian description must be flagged");
  assert.equal(result.errors.enTitle, undefined, "English title must not be flagged when disabled");

  // Title exceeding max length (200)
  const longTitleForm = {
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "my-project",
    faTitle: "a".repeat(201),
    faShortDescription: "کوتاه",
  };
  const longTitleRes = validateProjectCreateForm(longTitleForm);
  assert.equal(longTitleRes.isValid, false);
  assert.ok(longTitleRes.errors.faTitle);

  // Short description exceeding max length (1000)
  const longDescForm = {
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "my-project",
    faTitle: "عنوان معتبر",
    faShortDescription: "b".repeat(1001),
  };
  const longDescRes = validateProjectCreateForm(longDescForm);
  assert.equal(longDescRes.isValid, false);
  assert.ok(longDescRes.errors.faShortDescription);
});

test("admin.projects.create.ui - Optional English translation & completeness", () => {
  const baseForm = {
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "valid-project",
    faTitle: "عنوان پروژه",
    faShortDescription: "توضیحات کوتاه پروژه",
  };

  // 1. When English is disabled, it is completely ignored
  const disabledRes = validateProjectCreateForm({ ...baseForm, isEnglishEnabled: false });
  assert.equal(disabledRes.isValid, true);

  // 2. When English is enabled but completely empty -> completeness validation fails
  const enabledEmptyRes = validateProjectCreateForm({ ...baseForm, isEnglishEnabled: true });
  assert.equal(enabledEmptyRes.isValid, false);
  assert.ok(enabledEmptyRes.errors.enTitle);
  assert.ok(enabledEmptyRes.errors.enShortDescription);

  // 3. When English has title but missing description -> completeness validation fails
  const partialRes1 = validateProjectCreateForm({
    ...baseForm,
    isEnglishEnabled: true,
    enTitle: "English Title",
    enShortDescription: "",
  });
  assert.equal(partialRes1.isValid, false);
  assert.ok(partialRes1.errors.enShortDescription);

  // 4. When English has description but missing title -> completeness validation fails
  const partialRes2 = validateProjectCreateForm({
    ...baseForm,
    isEnglishEnabled: true,
    enTitle: "",
    enShortDescription: "English Short Description",
  });
  assert.equal(partialRes2.isValid, false);
  assert.ok(partialRes2.errors.enTitle);

  // 5. When English is fully completed -> passes
  const validEnglishRes = validateProjectCreateForm({
    ...baseForm,
    isEnglishEnabled: true,
    enTitle: "Valid English Title",
    enShortDescription: "Valid English Short Description",
  });
  assert.equal(validEnglishRes.isValid, true);
});

test("admin.projects.create.ui - External URL and date range validation", () => {
  // Valid URLs
  assert.equal(validateFormUrl("https://example.com").valid, true);
  assert.equal(validateFormUrl("http://localhost:3000/demo").valid, true);
  assert.equal(validateFormUrl("https://github.com/mohamad/portfolio").valid, true);
  assert.equal(validateFormUrl("").valid, true);
  assert.equal(validateFormUrl(null).valid, true);

  // Invalid URLs (credentials, traversal, protocols)
  assert.equal(validateFormUrl("ftp://example.com").valid, false);
  assert.equal(validateFormUrl("https://user:pass@example.com").valid, false);
  assert.equal(validateFormUrl("https://example.com/../etc/passwd").valid, false);
  assert.equal(validateFormUrl("https://example.com/%2e%2e/etc").valid, false);
  assert.equal(validateFormUrl("not-a-valid-url").valid, false);

  // Date ranges
  assert.equal(validateFormDateRange("2026-01-01", "2026-06-01").valid, true);
  assert.equal(validateFormDateRange("2026-01-01", "2026-01-01").valid, true);
  assert.equal(validateFormDateRange("2026-01-01", "").valid, true);
  assert.equal(validateFormDateRange("", "2026-06-01").valid, true);

  // Invalid date range (end before start)
  const invalidRange = validateFormDateRange("2026-06-01", "2026-01-01");
  assert.equal(invalidRange.valid, false);
  assert.equal(invalidRange.error, "END_DATE_BEFORE_START_DATE");
});

test("admin.projects.create.ui - Exact create payload mapping and independent statuses", () => {
  const completeForm = {
    slug: "  next-generation-portfolio  ",
    categoryId: "cat_123",
    isFeatured: true,
    displayOrder: "5",
    demoUrl: "  https://portfolio.demo.com  ",
    githubUrl: "https://github.com/mohamad/portfolio",
    featuredImageUrl: "https://images.unsplash.com/photo-1",
    startDate: "2026-01-15",
    endDate: "2026-06-30",
    technologyIds: ["tech_react", "tech_nextjs", "tech_react"], // duplicate should be deduplicated
    faTitle: "  پورتفولیو نسل جدید  ",
    faShortDescription: "  توضیحات کوتاه پورتفولیو فارسی  ",
    faFullContent: "  محتوای کامل و جامع به فارسی  ",
    faStatus: "PUBLISHED",
    isEnglishEnabled: true,
    enTitle: "  Next-Gen Portfolio  ",
    enShortDescription: "  English short summary  ",
    enFullContent: "  Full content documentation  ",
    enStatus: "DRAFT", // Independent from faStatus
  };

  const payload = buildProjectCreatePayload(completeForm);

  assert.equal(payload.slug, "next-generation-portfolio");
  assert.equal(payload.categoryId, "cat_123");
  assert.equal(payload.isFeatured, true);
  assert.equal(payload.displayOrder, 5);
  assert.equal(payload.demoUrl, "https://portfolio.demo.com");
  assert.equal(payload.githubUrl, "https://github.com/mohamad/portfolio");
  assert.equal(payload.featuredImageUrl, "https://images.unsplash.com/photo-1");
  assert.ok(payload.startDate.startsWith("2026-01-15"));
  assert.ok(payload.endDate.startsWith("2026-06-30"));
  assert.deepEqual(payload.technologyIds, ["tech_react", "tech_nextjs"]);

  // Persian translation
  assert.equal(payload.translations.fa.title, "پورتفولیو نسل جدید");
  assert.equal(payload.translations.fa.shortDescription, "توضیحات کوتاه پورتفولیو فارسی");
  assert.equal(payload.translations.fa.fullContent, "محتوای کامل و جامع به فارسی");
  assert.equal(payload.translations.fa.status, "PUBLISHED");

  // English translation is present and independent
  assert.ok(payload.translations.en);
  assert.equal(payload.translations.en.title, "Next-Gen Portfolio");
  assert.equal(payload.translations.en.shortDescription, "English short summary");
  assert.equal(payload.translations.en.fullContent, "Full content documentation");
  assert.equal(payload.translations.en.status, "DRAFT");

  // When English is disabled, payload.translations.en is not included
  const payloadNoEn = buildProjectCreatePayload({ ...completeForm, isEnglishEnabled: false });
  assert.equal(payloadNoEn.translations.en, undefined);
});

test("admin.projects.create.ui - Empty category and technology catalog handling", () => {
  const formWithEmptyRelations = {
    ...DEFAULT_CREATE_FORM_STATE,
    slug: "standalone-project",
    faTitle: "پروژه مستقل",
    faShortDescription: "پروژه بدون دسته‌بندی و فناوری",
    categoryId: "",
    technologyIds: [],
  };

  const validation = validateProjectCreateForm(formWithEmptyRelations);
  assert.equal(validation.isValid, true);

  const payload = buildProjectCreatePayload(formWithEmptyRelations);
  assert.equal(payload.categoryId, null);
  assert.deepEqual(payload.technologyIds, []);
});

test("admin.projects.create.ui - Server error mapping (409, 400, 401, 500)", () => {
  // 1. Duplicate slug (409)
  const slugConflict = mapServerErrorsToForm({
    error: "SLUG_ALREADY_EXISTS",
    message: "Project slug already exists",
  });
  assert.equal(slugConflict.formError, "نامک وارد شده تکراری است.");
  assert.ok(slugConflict.fieldErrors.slug);

  // 2. Validation errors (400)
  const validationErrors = mapServerErrorsToForm({
    error: "VALIDATION_ERROR",
    fieldErrors: {
      fa_title: "PERSIAN_TITLE_REQUIRED",
      slug: "INVALID_SLUG_FORMAT",
      endDate: "END_DATE_BEFORE_START_DATE",
      demoUrl: "INVALID_URL",
    },
  });
  assert.equal(validationErrors.formError, "لطفاً خطاهای مشخص‌شده در فرم را اصلاح نمایید.");
  assert.ok(validationErrors.fieldErrors.faTitle);
  assert.ok(validationErrors.fieldErrors.slug);
  assert.ok(validationErrors.fieldErrors.endDate);
  assert.ok(validationErrors.fieldErrors.demoUrl);

  // 3. Unauthorized session (401)
  const unauthorized = mapServerErrorsToForm({
    error: "UNAUTHORIZED",
    message: "Authentication required",
  });
  assert.ok(unauthorized.formError.includes("نشست کاربری شما منقضی شده است"));

  // 4. Generic error with custom message
  const generic = mapServerErrorsToForm({
    error: "INTERNAL_ERROR",
    message: "Custom database failure message",
  });
  assert.equal(generic.formError, "Custom database failure message");

  // 5. Payload too large (413 / PAYLOAD_TOO_LARGE) Persian localization
  const payloadTooLarge = mapServerErrorsToForm({
    error: "PAYLOAD_TOO_LARGE",
    message: "Payload Too Large",
  });
  assert.equal(
    payloadTooLarge.formError,
    "حجم اطلاعات ارسالی بیش از حد مجاز (۶۴ کیلوبایت) است. لطفاً محتوای پروژه را کوتاه‌تر کنید."
  );

  const status413 = mapServerErrorsToForm({
    status: 413,
    error: "PAYLOAD_TOO_LARGE",
  });
  assert.equal(
    status413.formError,
    "حجم اطلاعات ارسالی بیش از حد مجاز (۶۴ کیلوبایت) است. لطفاً محتوای پروژه را کوتاه‌تر کنید."
  );
});
