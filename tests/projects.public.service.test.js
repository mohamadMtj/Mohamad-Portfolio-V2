import test from "node:test";
import assert from "node:assert/strict";
import {
  getPublishedProjects,
  getFeaturedProjects,
  normalizePublicProject,
} from "../src/modules/projects/projects.service.js";

// Helper to create a complete mock project record as returned by projects.repository
function createMockRawProject({
  id = "proj_cuid_123",
  slug = "alpha-system",
  isFeatured = false,
  displayOrder = 1,
  featuredImageAsset = {
    fileUrl: "/uploads/cover.webp",
    altText: "Alpha System Cover",
    fileName: "cover.webp",
  },
  featuredImageUrl = "https://example.com/fallback.jpg",
  demoUrl = "https://demo.example.com",
  githubUrl = "https://github.com/mohamadMtj/alpha",
  category = {
    slug: "backend",
    translations: [{ name: "توسعه بک‌اند", description: "سیستم‌های سرور" }],
  },
  translations = [
    {
      title: "سیستم آلفا",
      shortDescription: "معماری ماژولار مقیاس‌پذیر",
      status: "PUBLISHED",
    },
  ],
  technologies = [
    {
      displayOrder: 0,
      technology: { name: "Node.js", slug: "nodejs", icon: "node-icon" },
    },
    {
      displayOrder: 1,
      technology: { name: "PostgreSQL", slug: "postgresql", icon: "pg-icon" },
    },
  ],
  createdAt = new Date("2026-01-01T00:00:00Z"),
  updatedAt = new Date("2026-01-02T00:00:00Z"),
} = {}) {
  return {
    id,
    slug,
    isFeatured,
    displayOrder,
    featuredImageAsset,
    featuredImageUrl,
    demoUrl,
    githubUrl,
    category,
    translations,
    technologies,
    createdAt,
    updatedAt,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Published Persian & English Project DTOs
// ─────────────────────────────────────────────────────────────────────────────

test("projects.service - 1. Published Persian project DTO normalization", async () => {
  const rawProject = createMockRawProject();
  const mockRepo = {
    findPublishedProjects: async (locale) => {
      assert.equal(locale, "fa");
      return [rawProject];
    },
  };

  const results = await getPublishedProjects("fa", mockRepo);

  assert.equal(results.length, 1);
  const dto = results[0];

  assert.equal(dto.slug, "alpha-system");
  assert.equal(dto.title, "سیستم آلفا");
  assert.equal(dto.shortDescription, "معماری ماژولار مقیاس‌پذیر");
  assert.deepEqual(dto.coverImage, {
    url: "/uploads/cover.webp",
    altText: "Alpha System Cover",
  });
  assert.deepEqual(dto.category, {
    name: "توسعه بک‌اند",
    slug: "backend",
  });
  assert.deepEqual(dto.technologies, [
    { name: "Node.js", slug: "nodejs", icon: "node-icon" },
    { name: "PostgreSQL", slug: "postgresql", icon: "pg-icon" },
  ]);
  assert.equal(dto.demoUrl, "https://demo.example.com/");
  assert.equal(dto.githubUrl, "https://github.com/mohamadMtj/alpha");
  assert.equal(dto.isFeatured, false);
  assert.equal(dto.displayOrder, 1);
});

test("projects.service - 2. Published English project DTO normalization", async () => {
  const rawProject = createMockRawProject({
    slug: "alpha-system",
    translations: [
      {
        title: "Alpha System",
        shortDescription: "Scalable modular architecture",
        status: "PUBLISHED",
      },
    ],
    category: {
      slug: "backend",
      translations: [{ name: "Backend Development", description: "Server systems" }],
    },
  });

  const mockRepo = {
    findPublishedProjects: async (locale) => {
      assert.equal(locale, "en");
      return [rawProject];
    },
  };

  const results = await getPublishedProjects("en", mockRepo);

  assert.equal(results.length, 1);
  const dto = results[0];

  assert.equal(dto.slug, "alpha-system");
  assert.equal(dto.title, "Alpha System");
  assert.equal(dto.shortDescription, "Scalable modular architecture");
  assert.deepEqual(dto.category, {
    name: "Backend Development",
    slug: "backend",
  });
});

test("projects.service - 3. Independent locale behavior: excludes unpublished or mismatched translations", async () => {
  // Project where English translation is DRAFT
  const projectWithDraftEn = createMockRawProject({
    translations: [
      {
        title: "Draft English Title",
        shortDescription: "Draft description",
        status: "DRAFT",
      },
    ],
  });

  const mockRepo = {
    findPublishedProjects: async (locale) => {
      // Repository already filters, but service also guarantees normalization rejects non-PUBLISHED
      return locale === "en" ? [projectWithDraftEn] : [];
    },
  };

  const results = await getPublishedProjects("en", mockRepo);
  assert.deepEqual(results, []);
});

test("projects.service - 4. Invalid locale returns empty array without repository call", async () => {
  let called = false;
  const mockRepo = {
    findPublishedProjects: async () => {
      called = true;
      return [];
    },
  };

  assert.deepEqual(await getPublishedProjects("fr", mockRepo), []);
  assert.deepEqual(await getPublishedProjects("es", mockRepo), []);
  assert.deepEqual(await getPublishedProjects("", mockRepo), []);
  assert.deepEqual(await getPublishedProjects(null, mockRepo), []);
  assert.deepEqual(await getPublishedProjects(undefined, mockRepo), []);
  assert.deepEqual(await getPublishedProjects(123, mockRepo), []);

  assert.equal(called, false);
});

test("projects.service - 5. Disabled locale returns empty array", async () => {
  const mockRepo = {
    findPublishedProjects: async () => [],
  };

  const results = await getPublishedProjects("en", mockRepo);
  assert.deepEqual(results, []);
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Featured Projects & Limits
// ─────────────────────────────────────────────────────────────────────────────

test("projects.service - 6. Featured project normalization sets isFeatured=true", async () => {
  const rawFeatured = createMockRawProject({ isFeatured: true });
  const mockRepo = {
    findFeaturedProjects: async (locale, limit) => {
      assert.equal(locale, "fa");
      assert.equal(limit, 3);
      return [rawFeatured];
    },
  };

  const results = await getFeaturedProjects("fa", 3, mockRepo);
  assert.equal(results.length, 1);
  assert.equal(results[0].isFeatured, true);
});

test("projects.service - 7. Default Featured limit is 3 when omitted", async () => {
  let capturedLimit = null;
  const mockRepo = {
    findFeaturedProjects: async (locale, limit) => {
      capturedLimit = limit;
      return [];
    },
  };

  await getFeaturedProjects("fa", undefined, mockRepo);
  assert.equal(capturedLimit, 3);
});

test("projects.service - 8. Custom Featured limit passed directly to repository", async () => {
  let capturedLimit = null;
  const mockRepo = {
    findFeaturedProjects: async (locale, limit) => {
      capturedLimit = limit;
      return [];
    },
  };

  await getFeaturedProjects("fa", 6, mockRepo);
  assert.equal(capturedLimit, 6);
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Media & URL Precedence & Rejections
// ─────────────────────────────────────────────────────────────────────────────

test("projects.service - 9. MediaAsset URL takes precedence over direct featuredImageUrl", () => {
  const project = createMockRawProject({
    featuredImageAsset: {
      fileUrl: "/uploads/preferred-local.webp",
      altText: "Preferred Asset",
    },
    featuredImageUrl: "https://example.com/fallback-direct.jpg",
  });

  const dto = normalizePublicProject(project);
  assert.equal(dto.coverImage.url, "/uploads/preferred-local.webp");
  assert.equal(dto.coverImage.altText, "Preferred Asset");
});

test("projects.service - 10. Direct image URL fallback when MediaAsset is null", () => {
  const project = createMockRawProject({
    featuredImageAsset: null,
    featuredImageUrl: "https://example.com/direct-cover.jpg",
  });

  const dto = normalizePublicProject(project);
  assert.equal(dto.coverImage.url, "https://example.com/direct-cover.jpg");
  // AltText falls back to translation title when no asset altText is defined
  assert.equal(dto.coverImage.altText, "سیستم آلفا");
});

test("projects.service - 11. Invalid media URL rejection produces null coverImage", () => {
  // Dangerous schemes or directory traversal
  const project = createMockRawProject({
    featuredImageAsset: {
      fileUrl: "javascript:alert('xss')",
      altText: "Bad Asset",
    },
    featuredImageUrl: "C:\\Windows\\system32\\calc.exe",
  });

  const dto = normalizePublicProject(project);
  assert.equal(dto.coverImage, null);
});

test("projects.service - 12. Invalid demo/GitHub URLs are sanitized to null", () => {
  const project = createMockRawProject({
    demoUrl: "ftp://files.example.com", // Unsupported protocol
    githubUrl: "https://user:password@github.com/bad", // Embedded credentials
  });

  const dto = normalizePublicProject(project);
  assert.equal(dto.demoUrl, null);
  assert.equal(dto.githubUrl, null);
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Edge Cases: Category, Technologies, Field Leakage
// ─────────────────────────────────────────────────────────────────────────────

test("projects.service - 13. Missing category translation handles safely without placeholder", () => {
  const project = createMockRawProject({
    category: {
      slug: "empty-cat",
      translations: [], // No translation for this locale
    },
  });

  const dto = normalizePublicProject(project);
  assert.equal(dto.category, null);
});

test("projects.service - 14. Empty technology list returns empty array", () => {
  const project = createMockRawProject({
    technologies: [],
  });

  const dto = normalizePublicProject(project);
  assert.deepEqual(dto.technologies, []);

  const projectNullTech = createMockRawProject({
    technologies: null,
  });
  const dtoNull = normalizePublicProject(projectNullTech);
  assert.deepEqual(dtoNull.technologies, []);
});

test("projects.service - 15. No internal database fields leak into DTO", () => {
  const project = createMockRawProject({
    id: "secret_db_id",
    createdAt: new Date(),
    updatedAt: new Date(),
    categoryId: "cat_secret",
    featuredImageAssetId: "asset_secret",
  });

  const dto = normalizePublicProject(project);

  const allowedKeys = [
    "slug",
    "title",
    "shortDescription",
    "coverImage",
    "category",
    "technologies",
    "demoUrl",
    "githubUrl",
    "isFeatured",
    "displayOrder",
  ].sort();

  const actualKeys = Object.keys(dto).sort();
  assert.deepEqual(actualKeys, allowedKeys);

  assert.equal(dto.id, undefined);
  assert.equal(dto.createdAt, undefined);
  assert.equal(dto.updatedAt, undefined);
  assert.equal(dto.categoryId, undefined);
  assert.equal(dto.featuredImageAssetId, undefined);
});

test("projects.service - 16. Empty repository results return empty array", async () => {
  const mockRepo = {
    findPublishedProjects: async () => [],
    findFeaturedProjects: async () => [],
  };

  assert.deepEqual(await getPublishedProjects("fa", mockRepo), []);
  assert.deepEqual(await getFeaturedProjects("fa", 3, mockRepo), []);
});

test("projects.service - 17. Shared DTO normalization between published and featured queries", async () => {
  const project = createMockRawProject({ isFeatured: true });

  const mockRepo = {
    findPublishedProjects: async () => [project],
    findFeaturedProjects: async () => [project],
  };

  const published = await getPublishedProjects("fa", mockRepo);
  const featured = await getFeaturedProjects("fa", 3, mockRepo);

  assert.deepEqual(published[0], featured[0]);
});
