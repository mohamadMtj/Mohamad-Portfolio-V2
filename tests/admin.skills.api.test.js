import test from "node:test";
import assert from "node:assert/strict";
import { adminSkillsService } from "../src/modules/skills/admin.skills.service.js";
import { adminSkillsRepository } from "../src/modules/skills/admin.skills.repository.js";

test("admin.skills.service - Skill Category: slug format, translation, and deletion safety", async () => {
  // 1. Missing slug
  const r1 = await adminSkillsService.createSkillCategory(
    { slug: "", translations: [{ languageCode: "fa", name: "فرانت‌اند" }] },
    { adminId: "admin_1" }
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.fieldErrors?.slug, "SLUG_REQUIRED");

  // 2. Deletion blocked if category has skills
  const origFind = adminSkillsRepository.findSkillCategoryById;
  const origCount = adminSkillsRepository.countSkillsInCategory;

  adminSkillsRepository.findSkillCategoryById = async () => ({ id: "cat_1", slug: "frontend" });
  adminSkillsRepository.countSkillsInCategory = async () => 5;

  try {
    const res = await adminSkillsService.deleteSkillCategory("cat_1", { adminId: "admin_1" });
    assert.equal(res.ok, false);
    assert.equal(res.code, "CATEGORY_HAS_SKILLS");
    assert.equal(res.details?.skillsCount, 5);
  } finally {
    adminSkillsRepository.findSkillCategoryById = origFind;
    adminSkillsRepository.countSkillsInCategory = origCount;
  }
});

test("admin.skills.service - Skill Validation: name, category, proficiency bounds (0-100)", async () => {
  const origFindCat = adminSkillsRepository.findSkillCategoryById;
  adminSkillsRepository.findSkillCategoryById = async (id) => (id === "cat_valid" ? { id: "cat_valid" } : null);

  try {
    // 1. Missing name
    const r1 = await adminSkillsService.createSkill(
      { name: "", categoryId: "cat_valid", proficiency: 80 },
      { adminId: "admin_1" }
    );
    assert.equal(r1.ok, false);
    assert.equal(r1.fieldErrors?.name, "NAME_REQUIRED");

    // 2. Invalid category
    const r2 = await adminSkillsService.createSkill(
      { name: "React", categoryId: "non_existent", proficiency: 80 },
      { adminId: "admin_1" }
    );
    assert.equal(r2.ok, false);
    assert.equal(r2.fieldErrors?.categoryId, "CATEGORY_NOT_FOUND");

    // 3. Proficiency out of bounds (> 100)
    const r3 = await adminSkillsService.createSkill(
      { name: "React", categoryId: "cat_valid", proficiency: 150 },
      { adminId: "admin_1" }
    );
    assert.equal(r3.ok, false);
    assert.equal(r3.fieldErrors?.proficiency, "PROFICIENCY_OUT_OF_BOUNDS");

    // 4. Proficiency negative (< 0)
    const r4 = await adminSkillsService.createSkill(
      { name: "React", categoryId: "cat_valid", proficiency: -10 },
      { adminId: "admin_1" }
    );
    assert.equal(r4.ok, false);
    assert.equal(r4.fieldErrors?.proficiency, "PROFICIENCY_OUT_OF_BOUNDS");
  } finally {
    adminSkillsRepository.findSkillCategoryById = origFindCat;
  }
});

test("admin.skills.service - Skill: duplicate name in same category rejection", async () => {
  const origFindCat = adminSkillsRepository.findSkillCategoryById;
  const origFindSkill = adminSkillsRepository.findSkillByNameAndCategory;

  adminSkillsRepository.findSkillCategoryById = async () => ({ id: "cat_1" });
  adminSkillsRepository.findSkillByNameAndCategory = async (catId, name) => {
    if (name === "TypeScript") return { id: "existing_skill", name: "TypeScript" };
    return null;
  };

  try {
    const res = await adminSkillsService.createSkill(
      { name: "TypeScript", categoryId: "cat_1", proficiency: 90 },
      { adminId: "admin_1" }
    );
    assert.equal(res.ok, false);
    assert.equal(res.fieldErrors?.name, "SKILL_NAME_EXISTS_IN_CATEGORY");
  } finally {
    adminSkillsRepository.findSkillCategoryById = origFindCat;
    adminSkillsRepository.findSkillByNameAndCategory = origFindSkill;
  }
});
