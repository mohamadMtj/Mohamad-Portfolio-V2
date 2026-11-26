import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";

const techBrandSource = fs.readFileSync(
  path.join(process.cwd(), "src/components/skills/TechBrandIcon.js"),
  "utf8"
);

test("TechBrandIcon - resolves skill name before technology slug", () => {
  assert.ok(
    techBrandSource.includes("const nameKey = normalizeTechKey(name);") &&
      techBrandSource.includes("return nameKey || slugKey;"),
    "TechBrandIcon must prioritize skill.name over technology.slug so Python never renders Django icon"
  );
  assert.ok(
    techBrandSource.includes('case "python":') &&
      techBrandSource.includes('case "django":') &&
      techBrandSource.includes('case "nextjs":') &&
      techBrandSource.includes('case "nodejs":') &&
      techBrandSource.includes('case "vite":') &&
      techBrandSource.includes('case "react":') &&
      techBrandSource.includes('case "docker":') &&
      techBrandSource.includes('case "fastapi":') &&
      techBrandSource.includes('case "postgresql":') &&
      techBrandSource.includes('case "linux":') &&
      techBrandSource.includes('case "git":') &&
      techBrandSource.includes('case "github":'),
    "TechBrandIcon must define SVG brand marks for core stack technologies"
  );
});

test("Homepage section order - Hero -> About -> Technologies -> Skills -> FeaturedProjects -> Cta", () => {
  for (const relPath of ["src/app/(fa)/page.js", "src/app/(en)/en/page.js"]) {
    const src = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
    const order = [
      "<HeroSection",
      "<AboutSection",
      "<TechnologiesSection",
      "<SkillsSection",
      "<FeaturedProjectsSection",
      "<CtaSection",
    ];
    let prevIdx = -1;
    for (const tag of order) {
      const idx = src.indexOf(tag);
      assert.ok(idx > prevIdx, `${relPath} must render ${tag} in the approved order`);
      prevIdx = idx;
    }
    assert.ok(src.includes("domains={skillsCatalog?.categories || []}"));
  }
});

test("TechnologiesSection - renders Technical Domains without TechBrandIcon logos or percentages", () => {
  const techSectionSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/TechnologiesSection.js"),
    "utf8"
  );
  assert.equal(techSectionSrc.includes("TechBrandIcon"), false);
  assert.equal(techSectionSrc.includes("proficiency"), false);
  assert.ok(techSectionSrc.includes("domain.name"));
  assert.ok(techSectionSrc.includes("domain.description"));
});
