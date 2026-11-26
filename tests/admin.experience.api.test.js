import test from "node:test";
import assert from "node:assert/strict";
import { adminExperienceService } from "../src/modules/experience/admin.experience.service.js";

test("admin.experience.service - Experience Validation: company, dates, and current position", async () => {
  // 1. Missing company
  const r1 = await adminExperienceService.createExperience(
    { company: "", startDate: "2023-01-01", translations: [{ languageCode: "fa", position: "توسعه‌دهنده" }] },
    { adminId: "admin_1" }
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.fieldErrors?.company, "COMPANY_REQUIRED");

  // 2. Missing startDate
  const r2 = await adminExperienceService.createExperience(
    { company: "Tech Corp", translations: [{ languageCode: "fa", position: "توسعه‌دهنده" }] },
    { adminId: "admin_1" }
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.fieldErrors?.startDate, "START_DATE_REQUIRED");

  // 3. End date before start date
  const r3 = await adminExperienceService.createExperience(
    {
      company: "Tech Corp",
      startDate: "2023-06-01",
      endDate: "2022-01-01",
      isCurrent: false,
      translations: [{ languageCode: "fa", position: "توسعه‌دهنده" }],
    },
    { adminId: "admin_1" }
  );
  assert.equal(r3.ok, false);
  assert.equal(r3.fieldErrors?.endDate, "END_DATE_BEFORE_START_DATE");

  // 4. Missing Persian translation
  const r4 = await adminExperienceService.createExperience(
    {
      company: "Tech Corp",
      startDate: "2023-01-01",
      translations: [{ languageCode: "en", position: "Developer" }],
    },
    { adminId: "admin_1" }
  );
  assert.equal(r4.ok, false);
  assert.equal(r4.fieldErrors?.fa_position, "PERSIAN_POSITION_REQUIRED");
});

test("admin.experience.service - Education Validation: institution, degree, field of study, and dates", async () => {
  // 1. Missing institution
  const r1 = await adminExperienceService.createEducation(
    { institution: "", startDate: "2020-09-01", translations: [{ languageCode: "fa", degree: "کارشناسی", fieldOfStudy: "کامپیوتر" }] },
    { adminId: "admin_1" }
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.fieldErrors?.institution, "INSTITUTION_REQUIRED");

  // 2. End date before start date
  const r2 = await adminExperienceService.createEducation(
    {
      institution: "دانشگاه شریف",
      startDate: "2020-09-01",
      endDate: "2019-01-01",
      isCurrent: false,
      translations: [{ languageCode: "fa", degree: "کارشناسی", fieldOfStudy: "کامپیوتر" }],
    },
    { adminId: "admin_1" }
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.fieldErrors?.endDate, "END_DATE_BEFORE_START_DATE");

  // 3. Missing Persian degree / field
  const r3 = await adminExperienceService.createEducation(
    {
      institution: "دانشگاه شریف",
      startDate: "2020-09-01",
      translations: [{ languageCode: "en", degree: "BS", fieldOfStudy: "CS" }],
    },
    { adminId: "admin_1" }
  );
  assert.equal(r3.ok, false);
  assert.equal(r3.fieldErrors?.fa_degree, "PERSIAN_DEGREE_REQUIRED");
});
