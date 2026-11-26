import test from "node:test";
import assert from "node:assert/strict";
import {
  findPublishedProjects,
  findFeaturedProjects,
  isLanguageEnabled,
} from "../src/modules/projects/projects.repository.js";

/**
 * Creates a mock Prisma client capturing all invocation parameters.
 *
 * @param {Object} options
 * @param {string[]} [options.enabledLanguages=["fa", "en"]]
 * @param {Array<Object>} [options.mockProjects=[]]
 * @returns {Object}
 */
function createMockPrisma({
  enabledLanguages = ["fa", "en"],
  mockProjects = [],
} = {}) {
  const calls = {
    languageFindUnique: [],
    projectFindMany: [],
  };

  return {
    calls,
    language: {
      async findUnique(args) {
        calls.languageFindUnique.push(args);
        const code = args?.where?.code;
        const isEnabled = enabledLanguages.includes(code);
        return isEnabled ? { id: `lang_${code}` } : null;
      },
    },
    project: {
      async findMany(args) {
        calls.projectFindMany.push(args);
        return mockProjects;
      },
    },
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Language Enablement & Invalid Locale Guards
// ─────────────────────────────────────────────────────────────────────────────

test("projects.repository - isLanguageEnabled: verifies active language", async () => {
  const mockPrisma = createMockPrisma({ enabledLanguages: ["fa"] });

  assert.equal(await isLanguageEnabled("fa", mockPrisma), true);
  assert.equal(await isLanguageEnabled("en", mockPrisma), false);
  assert.equal(await isLanguageEnabled("fr", mockPrisma), false);
  assert.equal(await isLanguageEnabled(null, mockPrisma), false);
  assert.equal(await isLanguageEnabled("", mockPrisma), false);
  assert.equal(await isLanguageEnabled(123, mockPrisma), false);
});

test("projects.repository - findPublishedProjects: invalid locale returns empty array without querying Prisma", async () => {
  const mockPrisma = createMockPrisma();

  assert.deepEqual(await findPublishedProjects("fr", mockPrisma), []);
  assert.deepEqual(await findPublishedProjects("es", mockPrisma), []);
  assert.deepEqual(await findPublishedProjects("", mockPrisma), []);
  assert.deepEqual(await findPublishedProjects(null, mockPrisma), []);
  assert.deepEqual(await findPublishedProjects(undefined, mockPrisma), []);
  assert.deepEqual(await findPublishedProjects(123, mockPrisma), []);

  assert.equal(mockPrisma.calls.languageFindUnique.length, 0);
  assert.equal(mockPrisma.calls.projectFindMany.length, 0);
});

test("projects.repository - findPublishedProjects: disabled language returns empty array without querying projects", async () => {
  const mockPrisma = createMockPrisma({ enabledLanguages: ["fa"] }); // English disabled

  const result = await findPublishedProjects("en", mockPrisma);
  assert.deepEqual(result, []);
  assert.equal(mockPrisma.calls.languageFindUnique.length, 1);
  assert.equal(mockPrisma.calls.languageFindUnique[0].where.code, "en");
  assert.equal(mockPrisma.calls.languageFindUnique[0].where.isEnabled, true);
  assert.equal(mockPrisma.calls.projectFindMany.length, 0);
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Publication Filtering & Locale Independence
// ─────────────────────────────────────────────────────────────────────────────

test("projects.repository - findPublishedProjects: queries only PUBLISHED translations for requested Persian locale", async () => {
  const mockPrisma = createMockPrisma({
    mockProjects: [
      { id: "proj_1", slug: "my-project", isFeatured: false, displayOrder: 1 },
    ],
  });

  const result = await findPublishedProjects("fa", mockPrisma);

  assert.equal(result.length, 1);
  assert.equal(mockPrisma.calls.projectFindMany.length, 1);

  const queryArgs = mockPrisma.calls.projectFindMany[0];

  // Where clause enforces PUBLISHED status and language code
  assert.deepEqual(queryArgs.where, {
    translations: {
      some: {
        language: { code: "fa", isEnabled: true },
        status: "PUBLISHED",
      },
    },
  });
});

test("projects.repository - findPublishedProjects: Persian and English publication states are independent", async () => {
  const mockPrisma = createMockPrisma();

  await findPublishedProjects("fa", mockPrisma);
  await findPublishedProjects("en", mockPrisma);

  assert.equal(mockPrisma.calls.projectFindMany.length, 2);

  // Persian call strictly checks code: "fa"
  assert.equal(
    mockPrisma.calls.projectFindMany[0].where.translations.some.language.code,
    "fa"
  );
  assert.equal(
    mockPrisma.calls.projectFindMany[0].where.translations.some.status,
    "PUBLISHED"
  );

  // English call strictly checks code: "en"
  assert.equal(
    mockPrisma.calls.projectFindMany[1].where.translations.some.language.code,
    "en"
  );
  assert.equal(
    mockPrisma.calls.projectFindMany[1].where.translations.some.status,
    "PUBLISHED"
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Deterministic Ordering & Relational Field Selection
// ─────────────────────────────────────────────────────────────────────────────

test("projects.repository - findPublishedProjects: deterministic ordering and relational field selection", async () => {
  const mockPrisma = createMockPrisma();

  await findPublishedProjects("fa", mockPrisma);

  const queryArgs = mockPrisma.calls.projectFindMany[0];

  // Deterministic ordering: displayOrder asc, createdAt asc, id asc
  assert.deepEqual(queryArgs.orderBy, [
    { displayOrder: "asc" },
    { createdAt: "asc" },
    { id: "asc" },
  ]);

  // Selected fields for public DTO normalization
  const sel = queryArgs.select;
  assert.equal(sel.id, true);
  assert.equal(sel.slug, true);
  assert.equal(sel.featuredImageUrl, true);
  assert.equal(sel.demoUrl, true);
  assert.equal(sel.githubUrl, true);
  assert.equal(sel.isFeatured, true);
  assert.equal(sel.displayOrder, true);

  // Featured Media Asset
  assert.deepEqual(sel.featuredImageAsset, {
    select: {
      fileUrl: true,
      altText: true,
      fileName: true,
    },
  });

  // Localized Category
  assert.deepEqual(sel.category, {
    select: {
      slug: true,
      translations: {
        where: {
          language: { code: "fa", isEnabled: true },
          status: "PUBLISHED",
        },
        select: {
          name: true,
          description: true,
        },
      },
    },
  });

  // Localized Translations
  assert.deepEqual(sel.translations, {
    where: {
      language: { code: "fa", isEnabled: true },
      status: "PUBLISHED",
    },
    select: {
      title: true,
      shortDescription: true,
      status: true,
    },
  });

  // Ordered Technologies
  assert.deepEqual(sel.technologies, {
    orderBy: { displayOrder: "asc" },
    select: {
      displayOrder: true,
      technology: {
        select: {
          name: true,
          slug: true,
          icon: true,
        },
      },
    },
  });
});

test("projects.repository - findPublishedProjects: returns empty array when query returns no projects", async () => {
  const mockPrisma = createMockPrisma({ mockProjects: [] });

  const result = await findPublishedProjects("fa", mockPrisma);
  assert.deepEqual(result, []);
  assert.equal(mockPrisma.calls.projectFindMany.length, 1);
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Featured Projects Filtering & Bounded Limits
// ─────────────────────────────────────────────────────────────────────────────

test("projects.repository - findFeaturedProjects: requires isFeatured=true and PUBLISHED translation", async () => {
  const mockPrisma = createMockPrisma();

  await findFeaturedProjects("fa", 3, mockPrisma);

  assert.equal(mockPrisma.calls.projectFindMany.length, 1);
  const queryArgs = mockPrisma.calls.projectFindMany[0];

  assert.deepEqual(queryArgs.where, {
    isFeatured: true,
    translations: {
      some: {
        language: { code: "fa", isEnabled: true },
        status: "PUBLISHED",
      },
    },
  });

  assert.equal(queryArgs.take, 3);
  assert.deepEqual(queryArgs.orderBy, [
    { displayOrder: "asc" },
    { createdAt: "asc" },
    { id: "asc" },
  ]);
});

test("projects.repository - findFeaturedProjects: default limit is 3 when omitted or undefined", async () => {
  const mockPrisma = createMockPrisma();

  await findFeaturedProjects("en", undefined, mockPrisma);

  const queryArgs = mockPrisma.calls.projectFindMany[0];
  assert.equal(queryArgs.take, 3);
});

test("projects.repository - findFeaturedProjects: applies custom valid limits", async () => {
  const mockPrisma = createMockPrisma();

  await findFeaturedProjects("fa", 6, mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[0].take, 6);

  await findFeaturedProjects("en", "10", mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[1].take, 10);
});

test("projects.repository - findFeaturedProjects: safely normalizes invalid and negative limits to default 3", async () => {
  const mockPrisma = createMockPrisma();

  await findFeaturedProjects("fa", -5, mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[0].take, 3);

  await findFeaturedProjects("fa", 0, mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[1].take, 3);

  await findFeaturedProjects("fa", "invalid", mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[2].take, 3);

  await findFeaturedProjects("fa", NaN, mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[3].take, 3);
});

test("projects.repository - findFeaturedProjects: bounds limit to maximum 50", async () => {
  const mockPrisma = createMockPrisma();

  await findFeaturedProjects("fa", 100, mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[0].take, 50);

  await findFeaturedProjects("en", 9999, mockPrisma);
  assert.equal(mockPrisma.calls.projectFindMany[1].take, 50);
});

test("projects.repository - findFeaturedProjects: guards against invalid locale and disabled language", async () => {
  const mockPrisma = createMockPrisma({ enabledLanguages: ["fa"] });

  assert.deepEqual(await findFeaturedProjects("invalid", 3, mockPrisma), []);
  assert.deepEqual(await findFeaturedProjects(null, 3, mockPrisma), []);
  assert.deepEqual(await findFeaturedProjects("en", 3, mockPrisma), []); // English disabled

  assert.equal(mockPrisma.calls.projectFindMany.length, 0);
});
