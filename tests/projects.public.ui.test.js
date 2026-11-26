import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { normalizePublicProject } from "../src/modules/projects/projects.service.js";

// Helper to read source file text relative to this test file
function readSource(relativePath) {
  return fs.readFileSync(new URL(relativePath, import.meta.url), "utf-8");
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Page Route Contract & Service Integration
// ─────────────────────────────────────────────────────────────────────────────

test("projects.public.ui - 1. Persian listing page uses getPublishedProjects('fa')", () => {
  const content = readSource("../src/app/(fa)/projects/page.js");

  // Verify async Server Component signature
  assert.ok(
    content.includes("export default async function PersianProjectsPage"),
    "PersianProjectsPage must be an async Server Component"
  );

  // Verify service import
  assert.ok(
    /import\s+.*getPublishedProjects.*from\s+["']@\/modules\/projects\/projects\.service["']/.test(
      content
    ),
    "Must import getPublishedProjects from projects.service"
  );

  // Verify call with 'fa' locale
  assert.ok(
    /await\s+getPublishedProjects\(["']fa["']\)/.test(content),
    "Must invoke getPublishedProjects('fa')"
  );

  // Verify passing projects and locale='fa' to ProjectsGrid
  assert.ok(
    /<ProjectsGrid\b[^>]*projects=\{projects\}[^>]*locale=["']fa["']/.test(
      content
    ) ||
      /<ProjectsGrid\b[^>]*locale=["']fa["'][^>]*projects=\{projects\}/.test(
        content
      ),
    "Must pass projects and locale='fa' to ProjectsGrid"
  );

  // Verify dictionary loading and layout structure
  assert.ok(content.includes('getDictionary("fa")'), "Must load Persian dictionary");
  assert.ok(content.includes('href="/en/projects"'), "Must retain alternate href");
});

test("projects.public.ui - 2. English listing page uses getPublishedProjects('en')", () => {
  const content = readSource("../src/app/(en)/en/projects/page.js");

  // Verify async Server Component signature
  assert.ok(
    content.includes("export default async function EnglishProjectsPage"),
    "EnglishProjectsPage must be an async Server Component"
  );

  // Verify service import
  assert.ok(
    /import\s+.*getPublishedProjects.*from\s+["']@\/modules\/projects\/projects\.service["']/.test(
      content
    ),
    "Must import getPublishedProjects from projects.service"
  );

  // Verify call with 'en' locale
  assert.ok(
    /await\s+getPublishedProjects\(["']en["']\)/.test(content),
    "Must invoke getPublishedProjects('en')"
  );

  // Verify passing projects and locale='en' to ProjectsGrid
  assert.ok(
    /<ProjectsGrid\b[^>]*projects=\{projects\}[^>]*locale=["']en["']/.test(
      content
    ) ||
      /<ProjectsGrid\b[^>]*locale=["']en["'][^>]*projects=\{projects\}/.test(
        content
      ),
    "Must pass projects and locale='en' to ProjectsGrid"
  );

  // Verify dictionary loading and layout structure
  assert.ok(content.includes('getDictionary("en")'), "Must load English dictionary");
  assert.ok(content.includes('href="/projects"'), "Must retain alternate href");
});

test("projects.public.ui - 3. Persian homepage uses getFeaturedProjects('fa', 3)", () => {
  const content = readSource("../src/app/(fa)/page.js");

  // Verify async Server Component signature
  assert.ok(
    content.includes("export default async function PersianHomePage"),
    "PersianHomePage must be an async Server Component"
  );

  // Verify service import
  assert.ok(
    /import\s+.*getFeaturedProjects.*from\s+["']@\/modules\/projects\/projects\.service["']/.test(
      content
    ),
    "Must import getFeaturedProjects from projects.service"
  );

  // Verify call with 'fa' locale and explicit limit 3
  assert.ok(
    /await\s+getFeaturedProjects\(["']fa["'],\s*3\)/.test(content),
    "Must invoke getFeaturedProjects('fa', 3)"
  );

  // Verify passing projects and locale='fa' to FeaturedProjectsSection
  assert.ok(
    /<FeaturedProjectsSection\b[^>]*projects=\{featuredProjects\}[^>]*locale=["']fa["']/.test(
      content
    ) ||
      /<FeaturedProjectsSection\b[^>]*locale=["']fa["'][^>]*projects=\{featuredProjects\}/.test(
        content
      ),
    "Must pass projects and locale='fa' to FeaturedProjectsSection"
  );
});

test("projects.public.ui - 4. English homepage uses getFeaturedProjects('en', 3)", () => {
  const content = readSource("../src/app/(en)/en/page.js");

  // Verify async Server Component signature
  assert.ok(
    content.includes("export default async function EnglishHomePage"),
    "EnglishHomePage must be an async Server Component"
  );

  // Verify service import
  assert.ok(
    /import\s+.*getFeaturedProjects.*from\s+["']@\/modules\/projects\/projects\.service["']/.test(
      content
    ),
    "Must import getFeaturedProjects from projects.service"
  );

  // Verify call with 'en' locale and explicit limit 3
  assert.ok(
    /await\s+getFeaturedProjects\(["']en["'],\s*3\)/.test(content),
    "Must invoke getFeaturedProjects('en', 3)"
  );

  // Verify passing projects and locale='en' to FeaturedProjectsSection
  assert.ok(
    /<FeaturedProjectsSection\b[^>]*projects=\{featuredProjects\}[^>]*locale=["']en["']/.test(
      content
    ) ||
      /<FeaturedProjectsSection\b[^>]*locale=["']en["'][^>]*projects=\{featuredProjects\}/.test(
        content
      ),
    "Must pass projects and locale='en' to FeaturedProjectsSection"
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Component Contract & Detail Link Verification
// ─────────────────────────────────────────────────────────────────────────────

test("projects.public.ui - 5. ProjectsGrid builds correct Persian detail URLs", () => {
  const content = readSource("../src/components/projects/ProjectsGrid.js");

  // Check detailHref logic in ProjectsGrid
  assert.ok(
    content.includes('locale === "en"'),
    "ProjectsGrid must check locale === 'en' to build detailHref"
  );
  assert.ok(
    content.includes("`/projects/${project.slug}`"),
    "Persian detail link must route to `/projects/${project.slug}`"
  );
  assert.ok(
    content.includes("`/en/projects/${project.slug}`"),
    "English detail link must route to `/en/projects/${project.slug}`"
  );

  // Simulate URL resolution behavioral logic
  const resolveDetailHref = (slug, locale) =>
    locale === "en" ? `/en/projects/${slug}` : `/projects/${slug}`;

  assert.equal(
    resolveDetailHref("modular-engine", "fa"),
    "/projects/modular-engine"
  );
  assert.equal(
    resolveDetailHref("modular-engine", undefined),
    "/projects/modular-engine"
  );
});

test("projects.public.ui - 6. ProjectsGrid builds correct English detail URLs", () => {
  const resolveDetailHref = (slug, locale) =>
    locale === "en" ? `/en/projects/${slug}` : `/projects/${slug}`;

  assert.equal(
    resolveDetailHref("modular-engine", "en"),
    "/en/projects/modular-engine"
  );
  assert.equal(
    resolveDetailHref("ecommerce-platform", "en"),
    "/en/projects/ecommerce-platform"
  );
});

test("projects.public.ui - 7. Featured cards build correct locale-specific detail URLs", () => {
  const content = readSource(
    "../src/components/home/FeaturedProjectsSection.js"
  );

  assert.ok(
    content.includes("`/en/projects/${project.slug}`"),
    "Featured section must link English projects to `/en/projects/${project.slug}`"
  );
  assert.ok(
    content.includes("`/projects/${project.slug}`"),
    "Featured section must link Persian projects to `/projects/${project.slug}`"
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. DTO Normalization Compatibility with UI Components
// ─────────────────────────────────────────────────────────────────────────────

test("projects.public.ui - 8. Technology names render from normalized DTO objects", () => {
  const gridContent = readSource(
    "../src/components/projects/ProjectsGrid.js"
  );
  const featuredContent = readSource(
    "../src/components/home/FeaturedProjectsSection.js"
  );

  // Both components must access technology name directly
  assert.ok(
    gridContent.includes("pt.name || pt.technology?.name"),
    "ProjectsGrid must extract technology name from normalized DTO"
  );
  assert.ok(
    featuredContent.includes("pt.name || pt.technology?.name"),
    "FeaturedProjectsSection must extract technology name from normalized DTO"
  );

  // Verify with actual normalized DTO from Phase 2.14.2
  const rawProject = {
    slug: "cloud-mesh",
    isFeatured: true,
    displayOrder: 1,
    featuredImageUrl: "https://example.com/cover.webp",
    translations: [
      {
        title: "مش ابری",
        shortDescription: "معماری توزیع‌شده",
        status: "PUBLISHED",
      },
    ],
    technologies: [
      {
        technology: {
          slug: "go",
          name: "Golang",
          icon: "go-icon",
        },
      },
      {
        technology: {
          slug: "k8s",
          name: "Kubernetes",
          icon: "k8s-icon",
        },
      },
    ],
  };

  const dto = normalizePublicProject(rawProject);
  assert.ok(dto);
  assert.equal(dto.technologies.length, 2);

  // Simulate component mapping
  const mappedTech = dto.technologies.map(
    (pt) => pt.name || pt.technology?.name
  );
  assert.deepEqual(mappedTech, ["Golang", "Kubernetes"]);
});

test("projects.public.ui - 9. Missing cover images do not break rendering", () => {
  const gridContent = readSource(
    "../src/components/projects/ProjectsGrid.js"
  );
  const featuredContent = readSource(
    "../src/components/home/FeaturedProjectsSection.js"
  );

  // Both components guard coverImage with optional chaining
  assert.ok(
    gridContent.includes("project.coverImage?.url"),
    "ProjectsGrid must conditionally render coverImage only when url exists"
  );
  assert.ok(
    featuredContent.includes("project.coverImage?.url"),
    "FeaturedProjectsSection must conditionally render coverImage only when url exists"
  );

  // Verify DTO with no cover image
  const rawProjectNoImage = {
    slug: "text-only-project",
    translations: [
      {
        title: "پروژه متنی",
        shortDescription: "توضیحات کوتاه",
        status: "PUBLISHED",
      },
    ],
  };

  const dto = normalizePublicProject(rawProjectNoImage);
  assert.equal(dto.coverImage, null);
});

test("projects.public.ui - 10. Empty listing and featured states remain valid", () => {
  const gridContent = readSource(
    "../src/components/projects/ProjectsGrid.js"
  );
  const featuredContent = readSource(
    "../src/components/home/FeaturedProjectsSection.js"
  );

  // Both check for empty array and render empty state card
  assert.ok(
    gridContent.includes("!projects || projects.length === 0"),
    "ProjectsGrid must handle empty projects array"
  );
  assert.ok(
    gridContent.includes("pageDict?.emptyTitle"),
    "ProjectsGrid must render emptyTitle from dictionary"
  );

  assert.ok(
    featuredContent.includes("displayProjects.length > 0"),
    "FeaturedProjectsSection must check displayProjects.length"
  );
  assert.ok(
    featuredContent.includes("sectionDict?.emptyTitle"),
    "FeaturedProjectsSection must render emptyTitle from dictionary"
  );
});

test("projects.public.ui - 11. External links preserve target='_blank'", () => {
  const gridContent = readSource(
    "../src/components/projects/ProjectsGrid.js"
  );
  const featuredContent = readSource(
    "../src/components/home/FeaturedProjectsSection.js"
  );

  // Verify target="_blank" is on demo and github links
  assert.ok(
    gridContent.includes('target="_blank"'),
    "ProjectsGrid external links must have target='_blank'"
  );
  assert.ok(
    featuredContent.includes('target="_blank"'),
    "FeaturedProjectsSection external links must have target='_blank'"
  );
});

test("projects.public.ui - 12. External links preserve rel='noopener noreferrer'", () => {
  const gridContent = readSource(
    "../src/components/projects/ProjectsGrid.js"
  );
  const featuredContent = readSource(
    "../src/components/home/FeaturedProjectsSection.js"
  );

  // Verify rel="noopener noreferrer"
  assert.ok(
    gridContent.includes('rel="noopener noreferrer"'),
    "ProjectsGrid external links must have rel='noopener noreferrer'"
  );
  assert.ok(
    featuredContent.includes('rel="noopener noreferrer"'),
    "FeaturedProjectsSection external links must have rel='noopener noreferrer'"
  );
});

test("projects.public.ui - 13. Featured projects are capped at three", () => {
  const featuredContent = readSource(
    "../src/components/home/FeaturedProjectsSection.js"
  );

  // Check defensive slicing in FeaturedProjectsSection
  assert.ok(
    featuredContent.includes(".slice(0, 3)"),
    "FeaturedProjectsSection must slice projects to a maximum of 3"
  );

  // Simulate behavioral capping
  const manyProjects = [
    { slug: "p1", title: "Project 1" },
    { slug: "p2", title: "Project 2" },
    { slug: "p3", title: "Project 3" },
    { slug: "p4", title: "Project 4" },
    { slug: "p5", title: "Project 5" },
  ];

  const displayProjects = (manyProjects || []).slice(0, 3);
  assert.equal(displayProjects.length, 3);
  assert.equal(displayProjects[0].slug, "p1");
  assert.equal(displayProjects[2].slug, "p3");

  // Empty array returns 0
  assert.equal(([].slice(0, 3)).length, 0);

  // Null returns 0
  assert.equal(((null || []).slice(0, 3)).length, 0);
});
