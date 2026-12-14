import assert from "node:assert/strict";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  ensureDevcontainerEnv,
  generatePostgresPassword,
} from "../.devcontainer/bootstrap-env.js";
import { POST as logoutRoute } from "../src/app/api/admin/auth/logout/route.js";
import { POST as aiChatRoute } from "../src/app/api/ai/chat/route.js";
import { getAiConfig } from "../src/modules/ai/ai.config.js";
import { __resetAiRateLimitsForTests } from "../src/modules/ai/ai.rateLimit.js";
import { isSameOriginRequest } from "../src/modules/projects/admin.projects.guard.js";
import {
  DEFAULT_FIXTURE_PATH,
  importPortfolioFixture,
  validatePortfolioFixture,
} from "../prisma/import-portfolio.js";

// ─────────────────────────────────────────────────────────────────────────────
// Helper: In-memory mock Prisma client supporting idempotent upserts & $transaction
// ─────────────────────────────────────────────────────────────────────────────
function createMockPrismaStore() {
  let seq = 1;
  const nextId = (prefix) => `${prefix}_${seq++}`;

  const db = {
    languages: [],
    mediaAssets: [],
    projectCategories: [],
    projectCategoryTranslations: [],
    technologies: [],
    profiles: [],
    profileTranslations: [],
    socialLinks: [],
    projects: [],
    projectTranslations: [],
    projectTechnologies: [],
    projectImages: [],
    skillCategories: [],
    skillCategoryTranslations: [],
    skills: [],
    experiences: [],
    experienceTranslations: [],
    educations: [],
    educationTranslations: [],
  };

  const upsertSingle = (list, prefix, matchFn, updateData, createData) => {
    const existing = list.find(matchFn);
    if (existing) {
      Object.assign(existing, updateData);
      return existing;
    }
    const created = { id: nextId(prefix), ...createData };
    list.push(created);
    return created;
  };

  const client = {
    _db: db,
    async $transaction(cb) {
      return cb(client);
    },
    language: {
      async updateMany({ where, data }) {
        let count = 0;
        for (const l of db.languages) {
          if (where?.isDefault === undefined || l.isDefault === where.isDefault) {
            Object.assign(l, data);
            count += 1;
          }
        }
        return { count };
      },
      async upsert({ where, update, create }) {
        const existing = db.languages.find((r) => r.code === where.code);
        const nextIsDefault = existing ? Boolean(update.isDefault) : Boolean(create.isDefault);
        if (
          nextIsDefault &&
          db.languages.some((r) => r.isDefault === true && (!existing || r.id !== existing.id))
        ) {
          const err = new Error("Unique constraint failed on the fields: (`Language_one_default_true`)");
          err.code = "P2002";
          throw err;
        }
        return upsertSingle(db.languages, "lang", (r) => r.code === where.code, update, create);
      },
    },
    mediaAsset: {
      async findFirst({ where }) {
        return db.mediaAssets.find((r) => r.fileUrl === where.fileUrl) || null;
      },
      async update({ where, data }) {
        const item = db.mediaAssets.find((r) => r.id === where.id);
        Object.assign(item, data);
        return item;
      },
      async create({ data }) {
        const item = { id: nextId("media"), ...data };
        db.mediaAssets.push(item);
        return item;
      },
    },
    projectCategory: {
      async upsert({ where, update, create }) {
        return upsertSingle(
          db.projectCategories,
          "pcat",
          (r) => r.slug === where.slug,
          update,
          create
        );
      },
    },
    projectCategoryTranslation: {
      async upsert({ where, update, create }) {
        const k = where.categoryId_languageId;
        return upsertSingle(
          db.projectCategoryTranslations,
          "pcatt",
          (r) => r.categoryId === k.categoryId && r.languageId === k.languageId,
          update,
          create
        );
      },
    },
    technology: {
      async findUnique({ where }) {
        if (where.slug !== undefined) {
          return db.technologies.find((r) => r.slug === where.slug) || null;
        }
        if (where.name !== undefined) {
          return db.technologies.find((r) => r.name === where.name) || null;
        }
        return null;
      },
      async update({ where, data }) {
        const item = db.technologies.find((r) => r.id === where.id);
        if (
          data.name !== undefined &&
          db.technologies.some((r) => r.name === data.name && r.id !== item.id)
        ) {
          const err = new Error("Unique constraint failed on the fields: (`name`)");
          err.code = "P2002";
          throw err;
        }
        Object.assign(item, data);
        return item;
      },
      async create({ data }) {
        if (db.technologies.some((r) => r.slug === data.slug)) {
          const err = new Error("Unique constraint failed on the fields: (`slug`)");
          err.code = "P2002";
          throw err;
        }
        if (db.technologies.some((r) => r.name === data.name)) {
          const err = new Error("Unique constraint failed on the fields: (`name`)");
          err.code = "P2002";
          throw err;
        }
        const item = { id: nextId("tech"), ...data };
        db.technologies.push(item);
        return item;
      },
    },
    profile: {
      async findFirst() {
        return db.profiles[0] || null;
      },
      async update({ where, data }) {
        const item = db.profiles.find((r) => r.id === where.id);
        Object.assign(item, data);
        return item;
      },
      async create({ data }) {
        const item = { id: nextId("prof"), ...data };
        db.profiles.push(item);
        return item;
      },
    },
    profileTranslation: {
      async upsert({ where, update, create }) {
        const k = where.profileId_languageId;
        return upsertSingle(
          db.profileTranslations,
          "proft",
          (r) => r.profileId === k.profileId && r.languageId === k.languageId,
          update,
          create
        );
      },
    },
    socialLink: {
      async findFirst({ where }) {
        return (
          db.socialLinks.find(
            (r) =>
              r.profileId === where.profileId &&
              r.platform === where.platform &&
              r.url === where.url
          ) || null
        );
      },
      async update({ where, data }) {
        const item = db.socialLinks.find((r) => r.id === where.id);
        Object.assign(item, data);
        return item;
      },
      async create({ data }) {
        const item = { id: nextId("soc"), ...data };
        db.socialLinks.push(item);
        return item;
      },
    },
    project: {
      async upsert({ where, update, create }) {
        return upsertSingle(db.projects, "proj", (r) => r.slug === where.slug, update, create);
      },
    },
    projectTranslation: {
      async upsert({ where, update, create }) {
        const k = where.projectId_languageId;
        return upsertSingle(
          db.projectTranslations,
          "projt",
          (r) => r.projectId === k.projectId && r.languageId === k.languageId,
          update,
          create
        );
      },
    },
    projectTechnology: {
      async upsert({ where, update, create }) {
        const k = where.projectId_technologyId;
        return upsertSingle(
          db.projectTechnologies,
          "pt",
          (r) => r.projectId === k.projectId && r.technologyId === k.technologyId,
          update,
          create
        );
      },
    },
    projectImage: {
      async findFirst({ where }) {
        return (
          db.projectImages.find(
            (r) =>
              r.projectId === where.projectId &&
              r.mediaAssetId === where.mediaAssetId &&
              r.imageUrl === where.imageUrl
          ) || null
        );
      },
      async update({ where, data }) {
        const item = db.projectImages.find((r) => r.id === where.id);
        Object.assign(item, data);
        return item;
      },
      async create({ data }) {
        const item = { id: nextId("pimg"), ...data };
        db.projectImages.push(item);
        return item;
      },
    },
    skillCategory: {
      async upsert({ where, update, create }) {
        return upsertSingle(
          db.skillCategories,
          "scat",
          (r) => r.slug === where.slug,
          update,
          create
        );
      },
    },
    skillCategoryTranslation: {
      async upsert({ where, update, create }) {
        const k = where.categoryId_languageId;
        return upsertSingle(
          db.skillCategoryTranslations,
          "scatt",
          (r) => r.categoryId === k.categoryId && r.languageId === k.languageId,
          update,
          create
        );
      },
    },
    skill: {
      async upsert({ where, update, create }) {
        const k = where.categoryId_name;
        return upsertSingle(
          db.skills,
          "sk",
          (r) => r.categoryId === k.categoryId && r.name === k.name,
          update,
          create
        );
      },
    },
    experience: {
      async findFirst({ where }) {
        return (
          db.experiences.find(
            (r) =>
              r.company === where.company &&
              r.startDate.getTime() === where.startDate.getTime()
          ) || null
        );
      },
      async update({ where, data }) {
        const item = db.experiences.find((r) => r.id === where.id);
        Object.assign(item, data);
        return item;
      },
      async create({ data }) {
        const item = { id: nextId("exp"), ...data };
        db.experiences.push(item);
        return item;
      },
    },
    experienceTranslation: {
      async upsert({ where, update, create }) {
        const k = where.experienceId_languageId;
        return upsertSingle(
          db.experienceTranslations,
          "expt",
          (r) => r.experienceId === k.experienceId && r.languageId === k.languageId,
          update,
          create
        );
      },
    },
    education: {
      async findFirst({ where }) {
        return (
          db.educations.find(
            (r) =>
              r.institution === where.institution &&
              r.startDate.getTime() === where.startDate.getTime()
          ) || null
        );
      },
      async update({ where, data }) {
        const item = db.educations.find((r) => r.id === where.id);
        Object.assign(item, data);
        return item;
      },
      async create({ data }) {
        const item = { id: nextId("edu"), ...data };
        db.educations.push(item);
        return item;
      },
    },
    educationTranslation: {
      async upsert({ where, update, create }) {
        const k = where.educationId_languageId;
        return upsertSingle(
          db.educationTranslations,
          "edut",
          (r) => r.educationId === k.educationId && r.languageId === k.languageId,
          update,
          create
        );
      },
    },
  };

  return client;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Secret Cleanup & Codespaces Config Validation
// ─────────────────────────────────────────────────────────────────────────────
test("Codespaces Prep - .env.example is secret-free and .devcontainer enforces private PostgreSQL & port 3000", async () => {
  const envExample = await fsp.readFile(path.join(process.cwd(), ".env.example"), "utf8");
  assert.equal(/AIza[0-9A-Za-z_-]{20,}/.test(envExample), false);
  assert.equal(/AQ\.[0-9A-Za-z_-]{20,}/.test(envExample), false);
  assert.ok(envExample.includes('GEMINI_API_KEY=""'));

  const devcontainerRaw = await fsp.readFile(
    path.join(process.cwd(), ".devcontainer", "devcontainer.json"),
    "utf8"
  );
  const devcontainer = JSON.parse(devcontainerRaw);
  assert.equal(devcontainer.workspaceFolder, "/workspace");
  assert.equal(devcontainer.initializeCommand, "node .devcontainer/bootstrap-env.js");
  assert.deepEqual(devcontainer.forwardPorts, [3000]);
  assert.equal(devcontainer.portsAttributes["3000"].visibility, "private");
  assert.ok(devcontainer.postCreateCommand.includes("npm ci"));
  assert.ok(devcontainer.postCreateCommand.includes("npx prisma generate"));

  const composeRaw = await fsp.readFile(
    path.join(process.cwd(), ".devcontainer", "docker-compose.yml"),
    "utf8"
  );
  assert.ok(composeRaw.includes("postgres:18-alpine"));
  assert.ok(composeRaw.includes("portfolio_postgres_data"));
  assert.ok(composeRaw.includes("..:/workspace:cached"));
  assert.equal(/LOCAL_WORKSPACE_FOLDER_BASENAME/i.test(composeRaw), false);
  assert.equal(/POSTGRES_HOST_AUTH_METHOD/i.test(composeRaw), false);
  assert.equal(/\$\{POSTGRES_PASSWORD:-/i.test(composeRaw), false);

  // Compose must interpolate the exact same POSTGRES_PASSWORD variable for both db and app
  const passwordInterpMatches = composeRaw.match(/\$\{POSTGRES_PASSWORD:\?[^}]+\}/g) || [];
  assert.equal(passwordInterpMatches.length, 2);
  assert.equal(passwordInterpMatches[0], passwordInterpMatches[1]);
  assert.ok(composeRaw.includes("postgresql://${POSTGRES_USER:-portfolio}:${POSTGRES_PASSWORD:?"));
  assert.ok(composeRaw.includes("@db:5432/"));
  assert.equal(/^\s*ports:/m.test(composeRaw), false, "PostgreSQL ports must not be exposed publicly");

  // Gitignore excludes .devcontainer/.env via .env*
  const gitignoreRaw = await fsp.readFile(path.join(process.cwd(), ".gitignore"), "utf8");
  assert.ok(/^\.env\*$/m.test(gitignoreRaw));
});

test("Codespaces Prep - bootstrap-env generates strong random passwords and preserves existing valid values idempotently", async () => {
  const pw1 = generatePostgresPassword();
  const pw2 = generatePostgresPassword();
  assert.match(pw1, /^[a-f0-9]{48}$/);
  assert.match(pw2, /^[a-f0-9]{48}$/);
  assert.notEqual(pw1, pw2);

  const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), "portfolio-bootstrap-env-"));
  const tempEnvPath = path.join(tmpDir, ".devcontainer", ".env");

  try {
    // 1. Creates new .env cleanly when missing
    const first = await ensureDevcontainerEnv({ envPath: tempEnvPath });
    assert.equal(first.action, "created");
    const firstContent = await fsp.readFile(tempEnvPath, "utf8");
    const match1 = firstContent.match(/^POSTGRES_PASSWORD=([a-f0-9]{48})$/m);
    assert.ok(match1, "Expected 48-char hex POSTGRES_PASSWORD");

    // 2. Preserves exact existing password on repeated runs
    const second = await ensureDevcontainerEnv({ envPath: tempEnvPath });
    assert.equal(second.action, "preserved");
    const secondContent = await fsp.readFile(tempEnvPath, "utf8");
    assert.equal(secondContent, firstContent);

    // 3. Repairs malformed/missing password without dropping other existing lines
    await fsp.writeFile(tempEnvPath, "CUSTOM_VAR=keep_me\nPOSTGRES_PASSWORD=short\n", "utf8");
    const repaired = await ensureDevcontainerEnv({ envPath: tempEnvPath });
    assert.equal(repaired.action, "repaired");
    const repairedContent = await fsp.readFile(tempEnvPath, "utf8");
    assert.ok(repairedContent.includes("CUSTOM_VAR=keep_me"));
    const matchRepaired = repairedContent.match(/^POSTGRES_PASSWORD=([a-f0-9]{48})$/m);
    assert.ok(matchRepaired);
  } finally {
    await fsp.rm(tmpDir, { recursive: true, force: true });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Fixture Schema, Secrets & Asset Validation
// ─────────────────────────────────────────────────────────────────────────────
test("Codespaces Prep - portfolio-content.json passes validation, contains zero private records/secrets, and links valid assets", async () => {
  const raw = await fsp.readFile(DEFAULT_FIXTURE_PATH, "utf8");
  const fixture = JSON.parse(raw);

  // Reject any accidental secrets
  assert.equal(/AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{20,}|passwordHash/i.test(raw), false);

  const check = validatePortfolioFixture(fixture);
  assert.equal(check.valid, true, `Fixture errors: ${check.errors.join(", ")}`);
  assert.equal("phone" in (fixture.profile || {}), false);

  // Required public assets verified present on disk
  for (const staticAsset of fixture.requiredStaticAssets || []) {
    const cleanRel = staticAsset.replace(/^\/+/, "");
    assert.equal(
      fs.existsSync(path.join(process.cwd(), "public", cleanRel)),
      true,
      `Missing static asset: ${cleanRel}`
    );
  }
  for (const media of fixture.mediaAssets || []) {
    const cleanRel = media.fileUrl.replace(/^\/+/, "");
    assert.equal(
      fs.existsSync(path.join(process.cwd(), "public", cleanRel)),
      true,
      `Missing media asset: ${cleanRel}`
    );
  }

  // Validation rejects forbidden collections / phone / broken foreign keys
  assert.equal(validatePortfolioFixture({ ...fixture, admins: [] }).valid, false);
  assert.equal(validatePortfolioFixture({ ...fixture, contactMessages: [] }).valid, false);
  assert.equal(
    validatePortfolioFixture({
      ...fixture,
      profile: { ...fixture.profile, phone: "redacted" },
    }).valid,
    false
  );
  assert.equal(
    validatePortfolioFixture({
      ...fixture,
      projects: [{ slug: "bad", categorySlug: "nonexistent-cat", translations: [], technologies: [] }],
    }).valid,
    false
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Idempotent Import Tests (Mocked Transactional Prisma)
// ─────────────────────────────────────────────────────────────────────────────
test("Codespaces Prep - importPortfolioFixture is idempotent across repeated runs and preserves relationships", async () => {
  const raw = await fsp.readFile(DEFAULT_FIXTURE_PATH, "utf8");
  const fixture = JSON.parse(raw);
  const mockPrisma = createMockPrismaStore();

  const firstRun = await importPortfolioFixture(mockPrisma, fixture);
  const snapshotAfterFirst = {
    languages: mockPrisma._db.languages.length,
    mediaAssets: mockPrisma._db.mediaAssets.length,
    profiles: mockPrisma._db.profiles.length,
    projectCategories: mockPrisma._db.projectCategories.length,
    technologies: mockPrisma._db.technologies.length,
    projects: mockPrisma._db.projects.length,
    projectTranslations: mockPrisma._db.projectTranslations.length,
    projectTechnologies: mockPrisma._db.projectTechnologies.length,
    skillCategories: mockPrisma._db.skillCategories.length,
    skills: mockPrisma._db.skills.length,
    experiences: mockPrisma._db.experiences.length,
    educations: mockPrisma._db.educations.length,
  };

  assert.ok(firstRun.projects >= 1);
  assert.ok(snapshotAfterFirst.mediaAssets >= 1);
  const importedProject = mockPrisma._db.projects[0];
  assert.ok(importedProject.featuredImageAssetId, "Denj cover MediaAsset FK must stay linked");

  // Run a second time against the same populated store
  await importPortfolioFixture(mockPrisma, fixture);

  const snapshotAfterSecond = {
    languages: mockPrisma._db.languages.length,
    mediaAssets: mockPrisma._db.mediaAssets.length,
    profiles: mockPrisma._db.profiles.length,
    projectCategories: mockPrisma._db.projectCategories.length,
    technologies: mockPrisma._db.technologies.length,
    projects: mockPrisma._db.projects.length,
    projectTranslations: mockPrisma._db.projectTranslations.length,
    projectTechnologies: mockPrisma._db.projectTechnologies.length,
    skillCategories: mockPrisma._db.skillCategories.length,
    skills: mockPrisma._db.skills.length,
    experiences: mockPrisma._db.experiences.length,
    educations: mockPrisma._db.educations.length,
  };

  assert.deepEqual(snapshotAfterSecond, snapshotAfterFirst);
});

test("Codespaces Prep - Language default partial unique index switch and Technology name collision safety", async () => {
  const raw = await fsp.readFile(DEFAULT_FIXTURE_PATH, "utf8");
  const fixture = JSON.parse(raw);

  // 1. Existing DB has "en" marked default; fixture sets "fa" default and "en" non-default
  const mockPrisma = createMockPrismaStore();
  mockPrisma._db.languages.push({
    id: "lang_en_existing",
    code: "en",
    name: "English",
    nativeName: "English",
    direction: "ltr",
    isDefault: true,
    isEnabled: true,
    displayOrder: 1,
  });

  await importPortfolioFixture(mockPrisma, fixture);

  const faLang = mockPrisma._db.languages.find((l) => l.code === "fa");
  const enLang = mockPrisma._db.languages.find((l) => l.code === "en");
  assert.equal(faLang?.isDefault, true);
  assert.equal(enLang?.isDefault, false);
  assert.equal(mockPrisma._db.languages.filter((l) => l.isDefault).length, 1);

  // 2. Fixture rejecting >1 default language before DB transaction runs
  const badMultiDefault = {
    ...fixture,
    languages: fixture.languages.map((l) => ({ ...l, isDefault: true })),
  };
  assert.equal(validatePortfolioFixture(badMultiDefault).valid, false);

  // 3. Technology unique-name conflict (same name under different slug) fails cleanly without silent overwrite
  const collisionPrisma = createMockPrismaStore();
  collisionPrisma._db.technologies.push({
    id: "tech_existing_docker",
    name: "Docker",
    slug: "docker-legacy-slug",
    icon: "🐳",
    category: "DevOps",
  });

  await assert.rejects(
    () => importPortfolioFixture(collisionPrisma, fixture),
    /TECHNOLOGY_NAME_CONFLICT/
  );
  // Existing unrelated record preserved untouched
  assert.equal(collisionPrisma._db.technologies[0].slug, "docker-legacy-slug");
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Logout & Trusted Proxy Origin Validation Regression Tests
// ─────────────────────────────────────────────────────────────────────────────
test("Codespaces Prep - Trusted proxy origin checks protect local and Codespaces HTTPS while rejecting spoofed headers", async () => {
  const prevTrust = process.env.TRUST_PROXY;
  const prevCodespaceName = process.env.CODESPACE_NAME;
  const prevDomain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  const prevAppUrl = process.env.APP_URL;

  try {
    delete process.env.TRUST_PROXY;
    delete process.env.CODESPACE_NAME;
    delete process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
    delete process.env.APP_URL;

    // 1. Valid local same-origin request (TRUST_PROXY disabled)
    assert.equal(
      isSameOriginRequest(
        new Request("http://localhost:3000/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "http://localhost:3000",
            Host: "localhost:3000",
          },
        })
      ),
      true
    );

    // 2. Forwarded headers rejected when proxy trust is disabled (even with CODESPACE_NAME set!)
    process.env.CODESPACE_NAME = "real-space";
    const untrustedForwardedRes = await logoutRoute(
      new Request("http://localhost:3000/api/admin/auth/logout", {
        method: "POST",
        headers: {
          Origin: "https://real-space-3000.app.github.dev",
          Host: "localhost:3000",
          "x-forwarded-proto": "https",
          "x-forwarded-host": "real-space-3000.app.github.dev",
        },
      })
    );
    assert.equal(untrustedForwardedRes.status, 403);

    // 3. Client-provided spoofed CODESPACES header never grants trust
    assert.equal(
      isSameOriginRequest(
        new Request("http://localhost:3000/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "https://real-space-3000.app.github.dev",
            Host: "localhost:3000",
            CODESPACES: "true",
            "x-forwarded-proto": "https",
            "x-forwarded-host": "real-space-3000.app.github.dev",
          },
        })
      ),
      false
    );

    // Enable trusted proxy explicitly (mirroring .devcontainer/docker-compose.yml in Codespaces)
    process.env.TRUST_PROXY = "true";

    // 4. Valid Codespaces HTTPS request matching Host + x-forwarded-proto
    const matchingHostRes = await logoutRoute(
      new Request("https://real-space-3000.app.github.dev/api/admin/auth/logout", {
        method: "POST",
        headers: {
          Origin: "https://real-space-3000.app.github.dev",
          Host: "real-space-3000.app.github.dev",
          "x-forwarded-proto": "https",
        },
      })
    );
    assert.equal(matchingHostRes.status, 200);

    // 5. Valid Codespaces HTTPS request via x-forwarded-host matching exact CODESPACE_NAME
    const validTunneledRes = await logoutRoute(
      new Request("http://localhost:3000/api/admin/auth/logout", {
        method: "POST",
        headers: {
          Origin: "https://real-space-3000.app.github.dev",
          Host: "localhost:3000",
          "x-forwarded-proto": "https",
          "x-forwarded-host": "real-space-3000.app.github.dev",
        },
      })
    );
    assert.equal(validTunneledRes.status, 200);

    // 6. Mismatched CODESPACE_NAME rejected even with TRUST_PROXY=true
    const mismatchedSpaceRes = await logoutRoute(
      new Request("http://localhost:3000/api/admin/auth/logout", {
        method: "POST",
        headers: {
          Origin: "https://other-space-3000.app.github.dev",
          Host: "localhost:3000",
          "x-forwarded-proto": "https",
          "x-forwarded-host": "other-space-3000.app.github.dev",
        },
      })
    );
    assert.equal(mismatchedSpaceRes.status, 403);

    // 7. Fabricated syntactically valid *.app.github.dev hostname rejected when CODESPACE_NAME is unset
    delete process.env.CODESPACE_NAME;
    assert.equal(
      isSameOriginRequest(
        new Request("http://localhost:3000/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "https://fabricated-3000.app.github.dev",
            Host: "localhost:3000",
            "x-forwarded-proto": "https",
            "x-forwarded-host": "fabricated-3000.app.github.dev",
          },
        })
      ),
      false
    );

    // 8. Spoofed forwarded host from untrusted domain rejected
    process.env.CODESPACE_NAME = "real-space";
    assert.equal(
      isSameOriginRequest(
        new Request("http://localhost:3000/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "https://evil-attacker.com",
            Host: "localhost:3000",
            "x-forwarded-proto": "https",
            "x-forwarded-host": "evil-attacker.com",
          },
        })
      ),
      false
    );

    // 9. Cross-origin Origin rejected
    assert.equal(
      isSameOriginRequest(
        new Request("https://real-space-3000.app.github.dev/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "https://evil.example",
            Host: "real-space-3000.app.github.dev",
            "x-forwarded-proto": "https",
          },
        })
      ),
      false
    );

    // 10. Invalid / comma-ambiguous x-forwarded-proto rejected
    assert.equal(
      isSameOriginRequest(
        new Request("http://localhost:3000/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "https://real-space-3000.app.github.dev",
            Host: "localhost:3000",
            "x-forwarded-proto": "javascript",
            "x-forwarded-host": "real-space-3000.app.github.dev",
          },
        })
      ),
      false
    );
    assert.equal(
      isSameOriginRequest(
        new Request("http://localhost:3000/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "https://real-space-3000.app.github.dev",
            Host: "localhost:3000",
            "x-forwarded-proto": "https, http",
            "x-forwarded-host": "real-space-3000.app.github.dev",
          },
        })
      ),
      false
    );

    // 11. Protocol downgrade (http Origin when x-forwarded-proto is https) rejected
    assert.equal(
      isSameOriginRequest(
        new Request("https://real-space-3000.app.github.dev/api/admin/auth/logout", {
          method: "POST",
          headers: {
            Origin: "http://real-space-3000.app.github.dev",
            Host: "real-space-3000.app.github.dev",
            "x-forwarded-proto": "https",
          },
        })
      ),
      false
    );
  } finally {
    if (prevTrust === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = prevTrust;

    if (prevCodespaceName === undefined) delete process.env.CODESPACE_NAME;
    else process.env.CODESPACE_NAME = prevCodespaceName;

    if (prevDomain === undefined) delete process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
    else process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN = prevDomain;

    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Optional AI Provider Without Key Tests (DeepSeek default & Gemini switch)
// ─────────────────────────────────────────────────────────────────────────────
test("Codespaces Prep - POST /api/ai/chat fails gracefully with 503 when AI keys are absent and honors GEMINI_MODEL when Gemini is selected", async () => {
  __resetAiRateLimitsForTests();
  const prevProvider = process.env.AI_PROVIDER;
  const prevDeepSeekKey = process.env.DEEPSEEK_API_KEY;
  const prevKey = process.env.GEMINI_API_KEY;
  const prevEnabled = process.env.AI_ASSISTANT_ENABLED;
  const prevModel = process.env.GEMINI_MODEL;

  try {
    // 1. Default provider (DeepSeek) without DEEPSEEK_API_KEY fails gracefully with 503
    delete process.env.AI_PROVIDER;
    delete process.env.DEEPSEEK_API_KEY;
    process.env.AI_ASSISTANT_ENABLED = "true";

    const dsCfg = getAiConfig();
    assert.equal(dsCfg.provider, "deepseek");
    assert.equal(dsCfg.hasApiKey, false);

    // 2. Switching AI_PROVIDER=gemini without GEMINI_API_KEY honors GEMINI_MODEL and still fails 503
    process.env.AI_PROVIDER = "gemini";
    delete process.env.GEMINI_API_KEY;
    process.env.GEMINI_MODEL = "gemini-2.5-flash";

    const cfg = getAiConfig();
    assert.equal(cfg.provider, "gemini");
    assert.equal(cfg.hasApiKey, false);
    assert.equal(cfg.model, "gemini-2.5-flash");

    const res = await aiChatRoute(
      new Request("http://localhost:3000/api/ai/chat", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          Host: "localhost:3000",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: "Hello", locale: "en", sessionId: "sess_no_key" }),
      })
    );

    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.error, "MISSING_API_KEY");
    assert.ok(typeof body.message === "string" && body.message.length > 0);
  } finally {
    if (prevProvider === undefined) delete process.env.AI_PROVIDER;
    else process.env.AI_PROVIDER = prevProvider;

    if (prevDeepSeekKey === undefined) delete process.env.DEEPSEEK_API_KEY;
    else process.env.DEEPSEEK_API_KEY = prevDeepSeekKey;

    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;

    if (prevEnabled === undefined) delete process.env.AI_ASSISTANT_ENABLED;
    else process.env.AI_ASSISTANT_ENABLED = prevEnabled;

    if (prevModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = prevModel;

    __resetAiRateLimitsForTests();
  }
});
