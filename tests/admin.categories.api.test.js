import test from "node:test";
import assert from "node:assert/strict";
import { adminCategoriesService } from "../src/modules/categories/admin.categories.service.js";
import { adminCategoriesRepository } from "../src/modules/categories/admin.categories.repository.js";

test("admin.categories.service - Category Validation: slug format and uniqueness", async () => {
  // 1. Missing slug
  const r1 = await adminCategoriesService.createCategory(
    { slug: "", translations: [{ languageCode: "fa", name: "توسعه" }] },
    { adminId: "admin_1" }
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.fieldErrors?.slug, "SLUG_REQUIRED");

  // 2. Invalid slug format (uppercase / special characters)
  const r2 = await adminCategoriesService.createCategory(
    { slug: "Invalid Slug!", translations: [{ languageCode: "fa", name: "توسعه" }] },
    { adminId: "admin_1" }
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.fieldErrors?.slug, "SLUG_INVALID_FORMAT");

  // 3. Missing Persian translation
  const r3 = await adminCategoriesService.createCategory(
    { slug: "valid-slug", translations: [{ languageCode: "en", name: "Development" }] },
    { adminId: "admin_1" }
  );
  assert.equal(r3.ok, false);
  assert.equal(r3.fieldErrors?.fa_name, "PERSIAN_NAME_REQUIRED");
});

test("admin.categories.service - Category Deletion Safety: blocks deletion if projects reference it", async () => {
  const origFind = adminCategoriesRepository.findCategoryById;
  const origCount = adminCategoriesRepository.countProjectsUsingCategory;

  adminCategoriesRepository.findCategoryById = async () => ({ id: "cat_in_use", slug: "web-dev" });
  adminCategoriesRepository.countProjectsUsingCategory = async () => 3; // 3 projects link to this category

  try {
    const res = await adminCategoriesService.deleteCategory("cat_in_use", { adminId: "admin_1" });
    assert.equal(res.ok, false);
    assert.equal(res.code, "CATEGORY_IN_USE");
    assert.equal(res.details?.projectsCount, 3);
  } finally {
    adminCategoriesRepository.findCategoryById = origFind;
    adminCategoriesRepository.countProjectsUsingCategory = origCount;
  }
});

test("admin.categories.service - Technology Validation: name, slug, and usage safety", async () => {
  // 1. Name required
  const r1 = await adminCategoriesService.createTechnology(
    { name: "", slug: "react" },
    { adminId: "admin_1" }
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.fieldErrors?.name, "NAME_REQUIRED");

  // 2. Slug format
  const r2 = await adminCategoriesService.createTechnology(
    { name: "React", slug: "ReactJS!" },
    { adminId: "admin_1" }
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.fieldErrors?.slug, "SLUG_INVALID_FORMAT");

  // 3. Deletion blocked if technology in use by projects or skills
  const origFindTech = adminCategoriesRepository.findTechnologyById;
  const origCountProjects = adminCategoriesRepository.countProjectsUsingTechnology;
  const origCountSkills = adminCategoriesRepository.countSkillsUsingTechnology;

  adminCategoriesRepository.findTechnologyById = async () => ({ id: "tech_in_use", name: "React", slug: "react" });
  adminCategoriesRepository.countProjectsUsingTechnology = async () => 2;
  adminCategoriesRepository.countSkillsUsingTechnology = async () => 1;

  try {
    const res = await adminCategoriesService.deleteTechnology("tech_in_use", { adminId: "admin_1" });
    assert.equal(res.ok, false);
    assert.equal(res.code, "TECHNOLOGY_IN_USE");
    assert.equal(res.details?.projectsCount, 2);
    assert.equal(res.details?.skillsCount, 1);
  } finally {
    adminCategoriesRepository.findTechnologyById = origFindTech;
    adminCategoriesRepository.countProjectsUsingTechnology = origCountProjects;
    adminCategoriesRepository.countSkillsUsingTechnology = origCountSkills;
  }
});
