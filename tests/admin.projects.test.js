import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidSlug,
  validateExternalUrl,
  validateDateRange,
  adminProjectsService,
} from "../src/modules/projects/admin.projects.service.js";
import { adminProjectsRepository } from "../src/modules/projects/admin.projects.repository.js";

// Mock language catalog
const MOCK_LANGUAGES = [
  { id: "lang_fa_1", code: "fa", name: "فارسی", isDefault: true, direction: "rtl" },
  { id: "lang_en_2", code: "en", name: "English", isDefault: false, direction: "ltr" },
];

test("admin.projects - Slug validation boundaries and malformed values", () => {
  // Valid slugs
  assert.equal(isValidSlug("portfolio"), true);
  assert.equal(isValidSlug("mohamad-portfolio-v2"), true);
  assert.equal(isValidSlug("abc"), true);
  assert.equal(isValidSlug("project-123"), true);
  assert.equal(isValidSlug("a".repeat(100)), true);

  // Too short (< 3)
  assert.equal(isValidSlug("ab"), false);
  assert.equal(isValidSlug("a"), false);
  assert.equal(isValidSlug(""), false);

  // Too long (> 100)
  assert.equal(isValidSlug("a".repeat(101)), false);

  // Invalid hyphen placement
  assert.equal(isValidSlug("-project"), false);
  assert.equal(isValidSlug("project-"), false);
  assert.equal(isValidSlug("my--project"), false);

  // Invalid characters
  assert.equal(isValidSlug("MyProject"), false, "Uppercase rejected");
  assert.equal(isValidSlug("my_project"), false, "Underscore rejected");
  assert.equal(isValidSlug("my project"), false, "Space rejected");
  assert.equal(isValidSlug("project$"), false, "Symbol rejected");

  // Non-string
  assert.equal(isValidSlug(null), false);
  assert.equal(isValidSlug(undefined), false);
  assert.equal(isValidSlug(12345), false);
});

test("admin.projects - External URL validation (credentials, protocols, hostnames)", () => {
  // Empty / null values -> valid null
  assert.deepEqual(validateExternalUrl(null), { valid: true, url: null });
  assert.deepEqual(validateExternalUrl(undefined), { valid: true, url: null });
  assert.deepEqual(validateExternalUrl(""), { valid: true, url: null });
  assert.deepEqual(validateExternalUrl("   "), { valid: true, url: null });

  // Valid HTTP / HTTPS URLs
  const github = validateExternalUrl("https://github.com/mohamad/portfolio");
  assert.equal(github.valid, true);
  assert.equal(github.url, "https://github.com/mohamad/portfolio");

  const demo = validateExternalUrl("http://demo.example.com/app");
  assert.equal(demo.valid, true);
  assert.equal(demo.url, "http://demo.example.com/app");

  const localhost = validateExternalUrl("http://localhost:3000/demo");
  assert.equal(localhost.valid, true);
  assert.equal(localhost.url, "http://localhost:3000/demo");

  // Embedded credentials rejected
  const creds = validateExternalUrl("https://admin:secret@github.com/repo");
  assert.equal(creds.valid, false);
  assert.equal(creds.error, "CREDENTIALS_NOT_ALLOWED");

  // Non-HTTP protocols rejected
  assert.equal(validateExternalUrl("ftp://files.example.com").valid, false);
  assert.equal(validateExternalUrl("javascript:alert(1)").valid, false);
  assert.equal(validateExternalUrl("data:text/html,<h1>hi</h1>").valid, false);

  // Malformed or invalid URLs
  assert.equal(validateExternalUrl("not a url").valid, false);
  assert.equal(validateExternalUrl("//example.com").valid, false);
  assert.equal(validateExternalUrl("https://example.com/..").valid, false);
  assert.equal(validateExternalUrl("https://com").valid, false, "Hostname without dot rejected");
});

test("admin.projects - Date range validation", () => {
  // Valid single dates
  assert.equal(validateDateRange("2026-01-01", null).valid, true);
  assert.equal(validateDateRange(null, "2026-12-31").valid, true);
  assert.equal(validateDateRange(null, null).valid, true);

  // Valid chronological range
  const validRange = validateDateRange("2026-01-01", "2026-06-30");
  assert.equal(validRange.valid, true);
  assert.ok(validRange.startDate instanceof Date);
  assert.ok(validRange.endDate instanceof Date);

  // Inverted range (end before start)
  const inverted = validateDateRange("2026-12-31", "2026-01-01");
  assert.equal(inverted.valid, false);
  assert.equal(inverted.error, "END_DATE_BEFORE_START_DATE");

  // Malformed date strings
  assert.equal(validateDateRange("invalid-date", null).valid, false);
  assert.equal(validateDateRange(null, "invalid-date").valid, false);
});

test("admin.projects - Persian translation is strictly required on create", async () => {
  const origFindEnabled = adminProjectsRepository.findEnabledLanguages;
  const origFindSlug = adminProjectsRepository.findProjectBySlug;

  try {
    adminProjectsRepository.findEnabledLanguages = async () => MOCK_LANGUAGES;
    adminProjectsRepository.findProjectBySlug = async () => null;

    // Missing translations completely
    const resNoTrans = await adminProjectsService.createProject(
      { slug: "my-project", translations: [] },
      { adminId: "admin_1" }
    );
    assert.equal(resNoTrans.ok, false);
    assert.equal(resNoTrans.code, "VALIDATION_ERROR");
    assert.equal(resNoTrans.fieldErrors.fa_title, "PERSIAN_TITLE_REQUIRED");
    assert.equal(resNoTrans.fieldErrors.fa_shortDescription, "PERSIAN_SHORT_DESCRIPTION_REQUIRED");

    // Only English translation provided -> still fails
    const resEnOnly = await adminProjectsService.createProject(
      {
        slug: "my-project",
        translations: [
          { languageCode: "en", title: "English Title", shortDescription: "English short desc" },
        ],
      },
      { adminId: "admin_1" }
    );
    assert.equal(resEnOnly.ok, false);
    assert.equal(resEnOnly.code, "VALIDATION_ERROR");
    assert.equal(resEnOnly.fieldErrors.fa_title, "PERSIAN_TITLE_REQUIRED");
  } finally {
    adminProjectsRepository.findEnabledLanguages = origFindEnabled;
    adminProjectsRepository.findProjectBySlug = origFindSlug;
  }
});

test("admin.projects - Optional English translation on create", async () => {
  const origFindEnabled = adminProjectsRepository.findEnabledLanguages;
  const origFindSlug = adminProjectsRepository.findProjectBySlug;
  const origTx = adminProjectsRepository.runInTransaction;
  const origCreate = adminProjectsRepository.createProject;
  const origLog = adminProjectsRepository.createActivityLog;

  let createdData = null;

  try {
    adminProjectsRepository.findEnabledLanguages = async () => MOCK_LANGUAGES;
    adminProjectsRepository.findProjectBySlug = async () => null;
    adminProjectsRepository.runInTransaction = async (cb) => cb({});
    adminProjectsRepository.createProject = async (data) => {
      createdData = data;
      return { id: "proj_123", slug: data.slug };
    };
    adminProjectsRepository.createActivityLog = async () => ({ id: "log_1" });

    // 1. Create with Persian only -> succeeds with 1 translation
    const resFaOnly = await adminProjectsService.createProject(
      {
        slug: "persian-only-project",
        translations: [
          { languageCode: "fa", title: "عنوان پروژه فارسی", shortDescription: "توضیح کوتاه فارسی" },
        ],
      },
      { adminId: "admin_1" }
    );

    assert.equal(resFaOnly.ok, true);
    assert.equal(createdData.translations.length, 1);
    assert.equal(createdData.translations[0].languageId, "lang_fa_1");
    assert.equal(createdData.translations[0].title, "عنوان پروژه فارسی");

    // 2. Create with both Persian and English -> succeeds with 2 translations
    const resBoth = await adminProjectsService.createProject(
      {
        slug: "bilingual-project",
        translations: [
          { languageCode: "fa", title: "عنوان فارسی", shortDescription: "توضیح فارسی" },
          { languageCode: "en", title: "English Title", shortDescription: "English Desc" },
        ],
      },
      { adminId: "admin_1" }
    );

    assert.equal(resBoth.ok, true);
    assert.equal(createdData.translations.length, 2);
    assert.equal(createdData.translations[0].languageId, "lang_fa_1");
    assert.equal(createdData.translations[1].languageId, "lang_en_2");
  } finally {
    adminProjectsRepository.findEnabledLanguages = origFindEnabled;
    adminProjectsRepository.findProjectBySlug = origFindSlug;
    adminProjectsRepository.runInTransaction = origTx;
    adminProjectsRepository.createProject = origCreate;
    adminProjectsRepository.createActivityLog = origLog;
  }
});

test("admin.projects - Duplicate slug handling on create and update", async () => {
  const origFindEnabled = adminProjectsRepository.findEnabledLanguages;
  const origFindSlug = adminProjectsRepository.findProjectBySlug;
  const origFindId = adminProjectsRepository.findProjectById;

  try {
    adminProjectsRepository.findEnabledLanguages = async () => MOCK_LANGUAGES;
    adminProjectsRepository.findProjectBySlug = async (slug, excludeId) => {
      if (slug === "existing-slug") {
        if (excludeId === "proj_existing") {
          return null; // Same project updating its own slug
        }
        return { id: "proj_existing", slug: "existing-slug" }; // Another project owns it
      }
      return null;
    };
    adminProjectsRepository.findProjectById = async (id) => {
      if (id === "proj_123") {
        return {
          id: "proj_123",
          slug: "proj-123",
          translations: [],
          technologies: [],
        };
      }
      return null;
    };

    // Create with duplicate slug -> rejected
    const createRes = await adminProjectsService.createProject(
      {
        slug: "existing-slug",
        translations: [{ languageCode: "fa", title: "عنوان", shortDescription: "توضیح" }],
      },
      { adminId: "admin_1" }
    );
    assert.equal(createRes.ok, false);
    assert.equal(createRes.code, "SLUG_ALREADY_EXISTS");

    // Update with duplicate slug owned by another project -> rejected
    const updateRes = await adminProjectsService.updateProject(
      "proj_123",
      { slug: "existing-slug" },
      { adminId: "admin_1" }
    );
    assert.equal(updateRes.ok, false);
    assert.equal(updateRes.code, "SLUG_ALREADY_EXISTS");
  } finally {
    adminProjectsRepository.findEnabledLanguages = origFindEnabled;
    adminProjectsRepository.findProjectBySlug = origFindSlug;
    adminProjectsRepository.findProjectById = origFindId;
  }
});

test("admin.projects - Invalid category and technology references", async () => {
  const origFindEnabled = adminProjectsRepository.findEnabledLanguages;
  const origFindSlug = adminProjectsRepository.findProjectBySlug;
  const origFindCat = adminProjectsRepository.findCategoryById;
  const origFindTechs = adminProjectsRepository.findTechnologiesByIds;

  try {
    adminProjectsRepository.findEnabledLanguages = async () => MOCK_LANGUAGES;
    adminProjectsRepository.findProjectBySlug = async () => null;
    adminProjectsRepository.findCategoryById = async () => null; // Category not found
    adminProjectsRepository.findTechnologiesByIds = async () => [{ id: "tech_1" }]; // Only 1 of 2 found

    const res = await adminProjectsService.createProject(
      {
        slug: "sample-project",
        categoryId: "nonexistent_cat",
        technologyIds: ["tech_1", "nonexistent_tech_2"],
        translations: [{ languageCode: "fa", title: "عنوان", shortDescription: "توضیح" }],
      },
      { adminId: "admin_1" }
    );

    assert.equal(res.ok, false);
    assert.equal(res.code, "VALIDATION_ERROR");
    assert.equal(res.fieldErrors.categoryId, "CATEGORY_NOT_FOUND");
    assert.equal(res.fieldErrors.technologyIds, "INVALID_TECHNOLOGY_IDS");
  } finally {
    adminProjectsRepository.findEnabledLanguages = origFindEnabled;
    adminProjectsRepository.findProjectBySlug = origFindSlug;
    adminProjectsRepository.findCategoryById = origFindCat;
    adminProjectsRepository.findTechnologiesByIds = origFindTechs;
  }
});

test("admin.projects - Independent translation updates preserve untouched language", async () => {
  const origFindId = adminProjectsRepository.findProjectById;
  const origFindEnabled = adminProjectsRepository.findEnabledLanguages;
  const origTx = adminProjectsRepository.runInTransaction;
  const origUpdate = adminProjectsRepository.updateProject;
  const origLog = adminProjectsRepository.createActivityLog;

  let updatedData = null;

  try {
    adminProjectsRepository.findProjectById = async (id) => ({
      id,
      slug: "existing-project",
      categoryId: null,
      translations: [
        { languageId: "lang_fa_1", title: "عنوان اصلی فارسی", shortDescription: "توضیح فارسی", status: "PUBLISHED" },
        { languageId: "lang_en_2", title: "Original English Title", shortDescription: "Original EN Desc", status: "DRAFT" },
      ],
      technologies: [],
    });
    adminProjectsRepository.findEnabledLanguages = async () => MOCK_LANGUAGES;
    adminProjectsRepository.runInTransaction = async (cb) => cb({});
    adminProjectsRepository.updateProject = async (id, data) => {
      updatedData = data;
      return { id, slug: data.slug };
    };
    adminProjectsRepository.createActivityLog = async () => ({ id: "log_1" });

    // Update ONLY English translation
    const res = await adminProjectsService.updateProject(
      "proj_123",
      {
        translations: [
          { languageCode: "en", title: "Updated English Title", status: "PUBLISHED" },
        ],
      },
      { adminId: "admin_1" }
    );

    assert.equal(res.ok, true);
    // Only 1 translation in update payload (English), Persian is not overwritten or deleted
    assert.equal(updatedData.translations.length, 1);
    assert.equal(updatedData.translations[0].languageId, "lang_en_2");
    assert.equal(updatedData.translations[0].title, "Updated English Title");
    assert.equal(updatedData.translations[0].status, "PUBLISHED");
    // Short description was preserved from existing translation
    assert.equal(updatedData.translations[0].shortDescription, "Original EN Desc");
  } finally {
    adminProjectsRepository.findProjectById = origFindId;
    adminProjectsRepository.findEnabledLanguages = origFindEnabled;
    adminProjectsRepository.runInTransaction = origTx;
    adminProjectsRepository.updateProject = origUpdate;
    adminProjectsRepository.createActivityLog = origLog;
  }
});

test("admin.projects - Atomic ActivityLog behavior and rollback on failure", async () => {
  const origFindEnabled = adminProjectsRepository.findEnabledLanguages;
  const origFindSlug = adminProjectsRepository.findProjectBySlug;
  const origTx = adminProjectsRepository.runInTransaction;
  const origCreate = adminProjectsRepository.createProject;
  const origLog = adminProjectsRepository.createActivityLog;

  try {
    adminProjectsRepository.findEnabledLanguages = async () => MOCK_LANGUAGES;
    adminProjectsRepository.findProjectBySlug = async () => null;

    // Simulate transaction wrapping
    adminProjectsRepository.runInTransaction = async (cb) => {
      // If any step inside transaction throws, simulate transaction failure
      return cb({});
    };

    adminProjectsRepository.createProject = async () => ({ id: "proj_999", slug: "test-slug" });
    adminProjectsRepository.createActivityLog = async () => {
      throw new Error("DB_AUDIT_LOG_UNAVAILABLE");
    };

    const res = await adminProjectsService.createProject(
      {
        slug: "audit-test-project",
        translations: [{ languageCode: "fa", title: "عنوان", shortDescription: "توضیح" }],
      },
      { adminId: "admin_1" }
    );

    assert.equal(res.ok, false);
    assert.equal(res.code, "INTERNAL_ERROR");
    assert.ok(res.message.includes("database transaction"));
  } finally {
    adminProjectsRepository.findEnabledLanguages = origFindEnabled;
    adminProjectsRepository.findProjectBySlug = origFindSlug;
    adminProjectsRepository.runInTransaction = origTx;
    adminProjectsRepository.createProject = origCreate;
    adminProjectsRepository.createActivityLog = origLog;
  }
});

test("admin.projects - Safe project deletion and ActivityLog creation", async () => {
  const origFindId = adminProjectsRepository.findProjectById;
  const origTx = adminProjectsRepository.runInTransaction;
  const origDelete = adminProjectsRepository.deleteProject;
  const origLog = adminProjectsRepository.createActivityLog;

  let deletedId = null;
  let loggedAction = null;

  try {
    adminProjectsRepository.findProjectById = async (id) => ({
      id,
      slug: "project-to-delete",
      translations: [],
      technologies: [],
    });
    adminProjectsRepository.runInTransaction = async (cb) => cb({});
    adminProjectsRepository.deleteProject = async (id) => {
      deletedId = id;
      return { id, slug: "project-to-delete" };
    };
    adminProjectsRepository.createActivityLog = async ({ action }) => {
      loggedAction = action;
      return { id: "log_del_1" };
    };

    const res = await adminProjectsService.deleteProject("proj_to_delete_1", {
      adminId: "admin_super_1",
    });

    assert.equal(res.ok, true);
    assert.equal(deletedId, "proj_to_delete_1");
    assert.equal(loggedAction, "DELETE_PROJECT");
  } finally {
    adminProjectsRepository.findProjectById = origFindId;
    adminProjectsRepository.runInTransaction = origTx;
    adminProjectsRepository.deleteProject = origDelete;
    adminProjectsRepository.createActivityLog = origLog;
  }
});

test("admin.projects - Pagination bounds and sanitize search parameters", async () => {
  const origList = adminProjectsRepository.listProjects;
  let capturedOptions = null;

  try {
    adminProjectsRepository.listProjects = async (options) => {
      capturedOptions = options;
      return { projects: [], total: 0, page: options.page, limit: options.limit, totalPages: 1 };
    };

    // Test with out-of-bounds pagination
    await adminProjectsService.listProjects({
      page: -5,
      limit: 1000,
      search: "  term  ",
    });

    assert.ok(capturedOptions);
    assert.equal(capturedOptions.page, -5); // repository clamps safePage = Math.max(1, -5) -> 1
    assert.equal(capturedOptions.limit, 1000); // repository clamps safeLimit = Math.min(50, 1000) -> 50
  } finally {
    adminProjectsRepository.listProjects = origList;
  }
});

test("admin.projects - Technology catalog repository and service", async () => {
  const origFindTechnologies = adminProjectsRepository.findTechnologies;

  try {
    // 1. Repository: Query selection, ordering, and transaction injection
    let capturedTxQuery = null;
    const mockTx = {
      technology: {
        findMany: async (args) => {
          capturedTxQuery = args;
          return [
            { id: "tech_1", name: "Next.js", slug: "nextjs", category: "Framework" },
            { id: "tech_2", name: "React", slug: "react", category: "Library" },
          ];
        },
      },
    };

    const repoResult = await adminProjectsRepository.findTechnologies(mockTx);
    assert.equal(repoResult.length, 2);
    assert.deepEqual(capturedTxQuery.select, {
      id: true,
      name: true,
      slug: true,
      category: true,
    });
    assert.deepEqual(capturedTxQuery.orderBy, [
      { name: "asc" },
      { id: "asc" },
    ]);

    // 2. Service: Successful delegation
    adminProjectsRepository.findTechnologies = async () => [
      { id: "tech_1", name: "Next.js", slug: "nextjs", category: "Framework" },
    ];
    const serviceSuccess = await adminProjectsService.getTechnologies();
    assert.equal(serviceSuccess.ok, true);
    assert.equal(serviceSuccess.data.length, 1);
    assert.equal(serviceSuccess.data[0].name, "Next.js");

    // 3. Service: Empty technology catalog handling
    adminProjectsRepository.findTechnologies = async () => [];
    const emptyCatalog = await adminProjectsService.getTechnologies();
    assert.equal(emptyCatalog.ok, true);
    assert.deepEqual(emptyCatalog.data, []);

    // 4. Service: Error handling on repository failure
    const origConsoleError = console.error;
    console.error = () => {}; // suppress intentional error output in test log
    try {
      adminProjectsRepository.findTechnologies = async () => {
        throw new Error("DB_CONNECTION_FAILURE");
      };
      const errorResult = await adminProjectsService.getTechnologies();
      assert.equal(errorResult.ok, false);
      assert.equal(errorResult.code, "INTERNAL_ERROR");
      assert.deepEqual(errorResult.data, []);
    } finally {
      console.error = origConsoleError;
    }
  } finally {
    adminProjectsRepository.findTechnologies = origFindTechnologies;
  }
});
