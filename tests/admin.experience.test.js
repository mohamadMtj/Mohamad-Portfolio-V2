import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { toDateInputValue } from "../src/components/admin/experience/experienceDate.js";
import { adminExperienceRepository } from "../src/modules/experience/admin.experience.repository.js";
import { adminExperienceService } from "../src/modules/experience/admin.experience.service.js";

test("toDateInputValue - handles Prisma Date objects (RSC props) and ISO strings without crashing", () => {
  // Exact date shape from RSC-deserialized University of Golestan Education record
  const prismaDate = new Date("1402-01-07T00:00:00.000Z");
  assert.equal(toDateInputValue(prismaDate), "1402-01-07");

  // JSON-fetched ISO string shape
  assert.equal(toDateInputValue("1402-01-07T00:00:00.000Z"), "1402-01-07");
  assert.equal(toDateInputValue("2024-03-26"), "2024-03-26");

  // Missing or invalid dates return empty string without fabricating values
  assert.equal(toDateInputValue(null), "");
  assert.equal(toDateInputValue(undefined), "");
  assert.equal(toDateInputValue(""), "");
  assert.equal(toDateInputValue(new Date("invalid-date")), "");
  assert.equal(toDateInputValue("not-a-date"), "");
});

test("ExperienceListClient - initializes both Experience and Education edit modals via toDateInputValue", () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), "src/components/admin/experience/ExperienceListClient.js"),
    "utf8"
  );

  assert.equal(src.includes("startDate.slice("), false);
  assert.equal(src.includes("endDate.slice("), false);
  assert.ok(src.includes("toDateInputValue(experience?.startDate)"));
  assert.ok(src.includes("toDateInputValue(experience?.endDate)"));
  assert.ok(src.includes("toDateInputValue(education?.startDate)"));
  assert.ok(src.includes("toDateInputValue(education?.endDate)"));
});

test("ExperienceListClient - exposes bilingual Persian & English description fields in both Experience and Education forms", () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), "src/components/admin/experience/ExperienceListClient.js"),
    "utf8"
  );

  // Both modals must expose clearly labeled Persian & English description fields
  const faLabelMatches = src.match(/>توضیحات فارسی<\/label>/g) || [];
  const enLabelMatches = src.match(/>English Description<\/label>/g) || [];
  assert.equal(faLabelMatches.length, 2, "Expected توضیحات فارسی label in both Experience and Education modals");
  assert.equal(enLabelMatches.length, 2, "Expected English Description label in both Experience and Education modals");

  // Both modals initialize faDesc and enDesc from translations
  const faDescInitMatches = src.match(/useState\(faTrans\?\.description \|\| ""\)/g) || [];
  const enDescInitMatches = src.match(/useState\(enTrans\?\.description \|\| ""\)/g) || [];
  assert.equal(faDescInitMatches.length, 2);
  assert.equal(enDescInitMatches.length, 2);

  // Both modals serialize faDesc and enDesc into translation payloads
  const faPayloadMatches = src.match(/description:\s*faDesc\.trim\(\)\s*\|\|\s*null/g) || [];
  const enPayloadMatches = src.match(/description:\s*enDesc\.trim\(\)\s*\|\|\s*null/g) || [];
  assert.equal(faPayloadMatches.length, 2);
  assert.equal(enPayloadMatches.length, 2);
});

test("adminExperienceService - saves and updates bilingual fa and en descriptions for Experience and Education", async () => {
  const originals = {
    findEnabledLanguages: adminExperienceRepository.findEnabledLanguages,
    findExperienceById: adminExperienceRepository.findExperienceById,
    updateExperience: adminExperienceRepository.updateExperience,
    findEducationById: adminExperienceRepository.findEducationById,
    updateEducation: adminExperienceRepository.updateEducation,
    createActivityLog: adminExperienceRepository.createActivityLog,
    runInTransaction: adminExperienceRepository.runInTransaction,
  };

  let capturedExpUpdate = null;
  let capturedEduUpdate = null;

  adminExperienceRepository.findEnabledLanguages = async () => [
    { id: "lang_fa", code: "fa" },
    { id: "lang_en", code: "en" },
  ];
  adminExperienceRepository.runInTransaction = async (fn) => fn({});
  adminExperienceRepository.createActivityLog = async () => ({});

  adminExperienceRepository.findExperienceById = async () => ({
    id: "exp_1",
    company: "Test Co",
    companyUrl: null,
    logoAssetId: null,
    logoUrl: null,
    employmentType: "تمام وقت",
    startDate: new Date("2024-01-01T00:00:00.000Z"),
    endDate: null,
    isCurrent: true,
    displayOrder: 0,
    translations: [
      { languageId: "lang_fa", position: "توسعه‌دهنده", location: null, description: "قدیمی", status: "PUBLISHED" },
      { languageId: "lang_en", position: "Developer", location: null, description: "Old EN", status: "PUBLISHED" },
    ],
  });
  adminExperienceRepository.updateExperience = async (id, data) => {
    capturedExpUpdate = data;
    return { id, ...data };
  };

  adminExperienceRepository.findEducationById = async () => ({
    id: "edu_1",
    institution: "University of Golestan",
    logoAssetId: null,
    logoUrl: null,
    startDate: new Date("1402-01-07T00:00:00.000Z"),
    endDate: null,
    isCurrent: true,
    displayOrder: 0,
    translations: [
      { languageId: "lang_fa", degree: "کارشناسی", fieldOfStudy: "مهندسی کامپیوتر", grade: "17", description: null, status: "PUBLISHED" },
      { languageId: "lang_en", degree: "Bachelor's", fieldOfStudy: "Computer Engineering", grade: null, description: null, status: "PUBLISHED" },
    ],
  });
  adminExperienceRepository.updateEducation = async (id, data) => {
    capturedEduUpdate = data;
    return { id, ...data };
  };

  try {
    const expRes = await adminExperienceService.updateExperience(
      "exp_1",
      {
        company: "Test Co",
        startDate: "2024-01-01T00:00:00.000Z",
        isCurrent: true,
        translations: [
          { languageCode: "fa", position: "توسعه‌دهنده", description: "توضیحات جدید فارسی", status: "PUBLISHED" },
          { languageCode: "en", position: "Developer", description: "New English experience description", status: "PUBLISHED" },
        ],
      },
      { adminId: "admin_1" }
    );
    assert.equal(expRes.ok, true);
    assert.equal(capturedExpUpdate.translations.find((t) => t.languageId === "lang_fa")?.description, "توضیحات جدید فارسی");
    assert.equal(capturedExpUpdate.translations.find((t) => t.languageId === "lang_en")?.description, "New English experience description");

    const eduRes = await adminExperienceService.updateEducation(
      "edu_1",
      {
        institution: "University of Golestan",
        startDate: "1402-01-07T00:00:00.000Z",
        isCurrent: true,
        translations: [
          { languageCode: "fa", degree: "کارشناسی", fieldOfStudy: "مهندسی کامپیوتر", description: "توضیحات جدید تحصیلی", status: "PUBLISHED" },
          { languageCode: "en", degree: "Bachelor's", fieldOfStudy: "Computer Engineering", description: "New English education description", status: "PUBLISHED" },
        ],
      },
      { adminId: "admin_1" }
    );
    assert.equal(eduRes.ok, true);
    assert.equal(capturedEduUpdate.translations.find((t) => t.languageId === "lang_fa")?.description, "توضیحات جدید تحصیلی");
    assert.equal(capturedEduUpdate.translations.find((t) => t.languageId === "lang_en")?.description, "New English education description");
  } finally {
    Object.assign(adminExperienceRepository, originals);
  }
});
