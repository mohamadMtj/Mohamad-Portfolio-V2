import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  buildProjectsQueryString,
  getTranslationStatus,
  calculatePagination,
} from "../src/components/admin/projects/projectUiUtils.js";
import { ADMIN_NAV_ITEMS } from "../src/components/admin/adminNavConfig.js";

test("admin.projects.ui - Navigation config enables /admin/projects", () => {
  const projectsNav = ADMIN_NAV_ITEMS.find((item) => item.id === "projects");
  assert.ok(projectsNav, "Projects nav item must exist");
  assert.equal(projectsNav.available, true, "Projects nav must be enabled");
  assert.equal(projectsNav.href, "/admin/projects", "Projects nav must point to /admin/projects");
  assert.equal(projectsNav.badge, undefined, "Coming soon badge must be removed");
});

test("admin.projects.ui - Query parameter construction matches API contract", () => {
  // 1. Defaults produce empty query string
  assert.equal(buildProjectsQueryString({ page: 1, limit: 10, sortBy: "displayOrder", sortOrder: "asc" }), "");

  // 2. Custom page and limit
  const q1 = buildProjectsQueryString({ page: 3, limit: 20 });
  assert.equal(q1, "page=3&limit=20");

  // 3. Search and category
  const q2 = buildProjectsQueryString({ search: "portfolio", categoryId: "cat_123" });
  assert.equal(q2, "search=portfolio&categoryId=cat_123");

  // 4. Status and featured filter
  const q3 = buildProjectsQueryString({ status: "published", isFeatured: true });
  assert.equal(q3, "status=PUBLISHED&isFeatured=true");

  const q3b = buildProjectsQueryString({ status: "DRAFT", isFeatured: false });
  assert.equal(q3b, "status=DRAFT&isFeatured=false");

  // 5. Sorting options
  const q4 = buildProjectsQueryString({ sortBy: "createdAt", sortOrder: "desc" });
  assert.equal(q4, "sortBy=createdAt&sortOrder=desc");

  // 6. Unsupported values are sanitized out
  const q5 = buildProjectsQueryString({
    status: "INVALID_STATUS",
    sortBy: "unsupportedField",
    sortOrder: "random",
  });
  assert.equal(q5, "");
});

test("admin.projects.ui - Dual translation status resolution handles independent statuses and missing translations", () => {
  const mockProject = {
    id: "proj_1",
    slug: "my-portfolio",
    translations: [
      {
        id: "t_fa",
        title: "پورتفولیو من",
        shortDescription: "توضیحات فارسی",
        status: "PUBLISHED",
        language: { id: "l_fa", code: "fa", name: "فارسی" },
      },
      {
        id: "t_en",
        title: "My Portfolio",
        shortDescription: "English description",
        status: "DRAFT",
        language: { id: "l_en", code: "en", name: "English" },
      },
    ],
  };

  // 1. Persian status resolved
  const faStatus = getTranslationStatus(mockProject, "fa");
  assert.equal(faStatus.exists, true);
  assert.equal(faStatus.isTranslated, true);
  assert.equal(faStatus.status, "PUBLISHED");
  assert.equal(faStatus.title, "پورتفولیو من");

  // 2. English status resolved independently
  const enStatus = getTranslationStatus(mockProject, "en");
  assert.equal(enStatus.exists, true);
  assert.equal(enStatus.isTranslated, true);
  assert.equal(enStatus.status, "DRAFT");
  assert.equal(enStatus.title, "My Portfolio");

  // 3. Missing translation (e.g. German)
  const deStatus = getTranslationStatus(mockProject, "de");
  assert.equal(deStatus.exists, false);
  assert.equal(deStatus.isTranslated, false);
  assert.equal(deStatus.status, null);
  assert.equal(deStatus.title, null);

  // 4. Project with only Persian translation
  const singleLangProject = {
    id: "proj_2",
    slug: "persian-only",
    translations: [
      {
        id: "t_fa_2",
        title: "فقط فارسی",
        status: "PUBLISHED",
        language: { code: "fa" },
      },
    ],
  };

  const enMissing = getTranslationStatus(singleLangProject, "en");
  assert.equal(enMissing.exists, false);
  assert.equal(enMissing.isTranslated, false);

  // 5. Malformed project object
  assert.equal(getTranslationStatus(null, "fa").exists, false);
  assert.equal(getTranslationStatus({}, "fa").exists, false);
});

test("admin.projects.ui - Pagination math & boundary calculations", () => {
  // Empty results
  const p0 = calculatePagination({ total: 0, page: 1, limit: 10 });
  assert.equal(p0.totalPages, 1);
  assert.equal(p0.safePage, 1);
  assert.equal(p0.hasPrev, false);
  assert.equal(p0.hasNext, false);
  assert.equal(p0.startItem, 0);
  assert.equal(p0.endItem, 0);

  // 25 items with limit 10 (Page 1)
  const p1 = calculatePagination({ total: 25, page: 1, limit: 10 });
  assert.equal(p1.totalPages, 3);
  assert.equal(p1.safePage, 1);
  assert.equal(p1.hasPrev, false);
  assert.equal(p1.hasNext, true);
  assert.equal(p1.startItem, 1);
  assert.equal(p1.endItem, 10);

  // 25 items with limit 10 (Page 3 - Last page)
  const p3 = calculatePagination({ total: 25, page: 3, limit: 10 });
  assert.equal(p3.totalPages, 3);
  assert.equal(p3.safePage, 3);
  assert.equal(p3.hasPrev, true);
  assert.equal(p3.hasNext, false);
  assert.equal(p3.startItem, 21);
  assert.equal(p3.endItem, 25);

  // Out of bounds page clamped safely
  const pClamped = calculatePagination({ total: 25, page: 99, limit: 10 });
  assert.equal(pClamped.safePage, 3);
});

test("admin.projects.ui - New project CTA targets /admin/projects/new", () => {
  const content = fs.readFileSync(
    new URL("../src/components/admin/projects/ProjectsListClient.js", import.meta.url),
    "utf-8"
  );
  assert.ok(
    content.includes('href="/admin/projects/new"'),
    "ProjectsListClient must link directly to /admin/projects/new"
  );
  assert.ok(
    !content.includes("فرم ایجاد و ویرایش پروژه در فاز ۲.۱۳.۳.۳.۲ پیاده‌سازی خواهد شد"),
    "Placeholder coming soon message must be removed"
  );
});
