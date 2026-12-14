import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server.js";

import {
  INITIAL_HERO_JOB_TITLES,
  parseHeroJobTitlesConfig,
  validateHeroJobTitlesPayload,
} from "../src/modules/hero/hero.titles.js";
import {
  adminHeroService,
  getPublicHeroJobTitles,
} from "../src/modules/hero/hero.service.js";
import { resolveHeroRoles } from "../src/components/home/heroTextUtils.js";
import {
  GET as getHeroTitlesRoute,
  PUT as putHeroTitlesRoute,
} from "../src/app/api/admin/hero-titles/route.js";
import { authService } from "../src/modules/auth/auth.service.js";
import { heroTitlesRepository } from "../src/modules/hero/hero.titles.repository.js";

test("hero.titles - initial defaults and corrupted fallback handling", () => {
  assert.equal(INITIAL_HERO_JOB_TITLES.rotationIntervalSeconds, 3);
  assert.equal(INITIAL_HERO_JOB_TITLES.locales.en.staticTitle, "Full-Stack Developer");
  assert.deepEqual(INITIAL_HERO_JOB_TITLES.locales.en.rotatingTitles, [
    "AI Agent Developer",
    "Website Designer",
    "Generative AI Engineer",
  ]);
  assert.equal(INITIAL_HERO_JOB_TITLES.locales.fa.staticTitle, "توسعه‌دهنده فول‌استک");
  assert.deepEqual(INITIAL_HERO_JOB_TITLES.locales.fa.rotatingTitles, [
    "توسعه‌دهنده عامل‌های هوشمند",
    "طراح وب‌سایت",
    "مهندس هوش مصنوعی مولد",
  ]);

  // Corrupted/null JSON falls back safely
  assert.deepEqual(parseHeroJobTitlesConfig(null), parseHeroJobTitlesConfig("not-json{"));
});

test("hero.titles - rejects invalid or excessively small intervals and empty titles", () => {
  const basePayload = parseHeroJobTitlesConfig(null);

  for (const badInterval of [0, 0.5, -3, "", "abc", 61]) {
    const res = validateHeroJobTitlesPayload({
      ...basePayload,
      rotationIntervalSeconds: badInterval,
    });
    assert.equal(res.ok, false, `Expected interval ${badInterval} to fail`);
    assert.ok(res.fieldErrors.rotationIntervalSeconds);
  }

  const emptyStatic = validateHeroJobTitlesPayload({
    ...basePayload,
    locales: {
      ...basePayload.locales,
      en: { ...basePayload.locales.en, staticTitle: "   " },
    },
  });
  assert.equal(emptyStatic.ok, false);
  assert.equal(emptyStatic.fieldErrors.en_staticTitle, "STATIC_TITLE_REQUIRED");

  const emptyList = validateHeroJobTitlesPayload({
    ...basePayload,
    locales: {
      ...basePayload.locales,
      fa: { ...basePayload.locales.fa, rotatingTitles: [] },
    },
  });
  assert.equal(emptyList.ok, false);
  assert.equal(emptyList.fieldErrors.fa_rotatingTitles, "AT_LEAST_ONE_ROTATING_TITLE_REQUIRED");
});

test("adminHeroService & getPublicHeroJobTitles - add, edit, delete, reorder, shared interval, persistence, and revalidation", async () => {
  let persistedRow = null;
  const fakeRepo = {
    async findSetting() {
      return persistedRow;
    },
    async saveSetting(serializedValue) {
      persistedRow = {
        id: "setting_hero_1",
        key: "hero_job_titles",
        value: serializedValue,
        isPublic: true,
        updatedAt: new Date("2026-12-09T12:00:00Z"),
      };
      return persistedRow;
    },
  };

  // 1. Add, edit, delete, reorder English; change Persian independently; change shared interval to 5s
  const revalidated = [];
  const updatePayload = {
    rotationIntervalSeconds: 5,
    locales: {
      en: {
        staticTitle: "Full-Stack Developer",
        rotatingTitles: [
          "Generative AI Engineer", // reordered
          "Staff AI Architect", // edited & added
        ], // Website Designer deleted
      },
      fa: {
        staticTitle: "معمار سیستم و فول‌استک",
        rotatingTitles: [
          "طراح وب‌سایت",
          "مهندس هوش مصنوعی مولد",
          "توسعه‌دهنده ایجنت‌های هوشمند",
        ],
      },
    },
  };

  const savedRes = await adminHeroService.updateHeroJobTitles(updatePayload, {
    adminId: "admin_1",
    ipAddress: "127.0.0.1",
    repository: fakeRepo,
    revalidateFn: (p) => revalidated.push(p),
  });
  assert.equal(savedRes.ok, true);
  assert.deepEqual(revalidated, ["/", "/en"]);

  // 2. Simulate full page reload reading from persistence
  const reloadedAdmin = await adminHeroService.getHeroJobTitles({ repository: fakeRepo });
  assert.equal(reloadedAdmin.ok, true);
  assert.equal(reloadedAdmin.data.hasPersistedSetting, true);
  assert.equal(reloadedAdmin.data.rotationIntervalSeconds, 5);
  assert.deepEqual(reloadedAdmin.data.locales.en.rotatingTitles, [
    "Generative AI Engineer",
    "Staff AI Architect",
  ]);
  assert.equal(reloadedAdmin.data.locales.fa.staticTitle, "معمار سیستم و فول‌استک");

  // 3. Public Hero resolves identical persisted config & 5000ms interval for BOTH locales
  const publicConfig = await getPublicHeroJobTitles({ repository: fakeRepo });
  const enResolved = resolveHeroRoles({}, null, true, publicConfig);
  const faResolved = resolveHeroRoles({}, null, false, publicConfig);

  assert.equal(enResolved.rotationIntervalMs, 5000);
  assert.equal(faResolved.rotationIntervalMs, 5000);
  assert.equal(enResolved.roleLead, "Full-Stack Developer");
  assert.deepEqual(enResolved.rotatingTitles, [
    "Generative AI Engineer",
    "Staff AI Architect",
  ]);
  assert.equal(faResolved.roleLead, "معمار سیستم و فول‌استک");
  assert.deepEqual(faResolved.rotatingTitles, [
    "طراح وب‌سایت",
    "مهندس هوش مصنوعی مولد",
    "توسعه‌دهنده ایجنت‌های هوشمند",
  ]);
});

test("/api/admin/hero-titles - enforces auth, CSRF, validation, and mocked persistence", async () => {
  const unauthReq = new NextRequest("http://localhost:3000/api/admin/hero-titles", {
    method: "GET",
  });
  const unauthRes = await getHeroTitlesRoute(unauthReq);
  assert.equal(unauthRes.status, 401);

  const origValidate = authService.validateSession;
  const origFind = heroTitlesRepository.findSetting;
  const origSave = heroTitlesRepository.saveSetting;

  let stored = null;
  authService.validateSession = async () => ({
    valid: true,
    admin: { id: "admin_1", username: "admin", role: "SUPER_ADMIN", isActive: true },
  });
  heroTitlesRepository.findSetting = async () => stored;
  heroTitlesRepository.saveSetting = async (serializedValue) => {
    stored = {
      id: "set_1",
      key: "hero_job_titles",
      value: serializedValue,
      isPublic: true,
      updatedAt: new Date().toISOString(),
    };
    return stored;
  };

  try {
    // Same-origin CSRF block on PUT
    const csrfReq = new NextRequest("http://localhost:3000/api/admin/hero-titles", {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
        host: "localhost:3000",
        cookie: "session_id=tok",
      },
      body: JSON.stringify(parseHeroJobTitlesConfig(null)),
    });
    const csrfRes = await putHeroTitlesRoute(csrfReq);
    assert.equal(csrfRes.status, 403);

    // Valid PUT persists
    const validPayload = {
      rotationIntervalSeconds: 4,
      locales: {
        en: {
          staticTitle: "Full-Stack Developer",
          rotatingTitles: ["AI Agent Developer", "Generative AI Engineer"],
        },
        fa: {
          staticTitle: "توسعه‌دهنده فول‌استک",
          rotatingTitles: ["توسعه‌دهنده عامل‌های هوشمند", "طراح وب‌سایت"],
        },
      },
    };
    const putReq = new NextRequest("http://localhost:3000/api/admin/hero-titles", {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
        cookie: "session_id=tok",
      },
      body: JSON.stringify(validPayload),
    });
    const putRes = await putHeroTitlesRoute(putReq);
    assert.equal(putRes.status, 200);
    const putJson = await putRes.json();
    assert.equal(putJson.data.rotationIntervalSeconds, 4);

    // Subsequent GET returns persisted state
    const getReq = new NextRequest("http://localhost:3000/api/admin/hero-titles", {
      method: "GET",
      headers: { cookie: "session_id=tok" },
    });
    const getRes = await getHeroTitlesRoute(getReq);
    assert.equal(getRes.status, 200);
    const getJson = await getRes.json();
    assert.equal(getJson.data.rotationIntervalSeconds, 4);
    assert.deepEqual(getJson.data.locales.en.rotatingTitles, [
      "AI Agent Developer",
      "Generative AI Engineer",
    ]);
  } finally {
    authService.validateSession = origValidate;
    heroTitlesRepository.findSetting = origFind;
    heroTitlesRepository.saveSetting = origSave;
  }
});
