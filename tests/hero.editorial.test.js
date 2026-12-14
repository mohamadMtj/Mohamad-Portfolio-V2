import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  splitHeroHeadline,
  splitHeroSubtitle,
  resolveHeroRoles,
  DEFAULT_ROTATING_JOB_TITLES,
} from "../src/components/home/heroTextUtils.js";
import { en } from "../src/lib/locales/en.js";
import { fa } from "../src/lib/locales/fa.js";

test("heroTextUtils - splits bilingual headlines cleanly without inventing copy", () => {
  assert.deepEqual(splitHeroHeadline("Mohamad Mataji"), {
    primaryLine: "Mohamad",
    accentLine: "Mataji",
  });
  assert.deepEqual(splitHeroHeadline("محمد متاجی"), {
    primaryLine: "محمد",
    accentLine: "متاجی",
  });
  assert.deepEqual(splitHeroHeadline("Mohamad"), {
    primaryLine: "Mohamad",
    accentLine: null,
  });
  assert.deepEqual(splitHeroHeadline(""), {
    primaryLine: "",
    accentLine: null,
  });
});

test("heroTextUtils - splits pipe-delimited bilingual subtitles cleanly", () => {
  assert.deepEqual(
    splitHeroSubtitle("Full-Stack Developer | AI Engineering Enthusiast"),
    {
      lead: "Full-Stack Developer",
      highlight: "AI Engineering Enthusiast",
    }
  );
  assert.deepEqual(
    splitHeroSubtitle("توسعه‌دهنده فول‌استک | علاقه‌مند به مهندسی هوش مصنوعی"),
    {
      lead: "توسعه‌دهنده فول‌استک",
      highlight: "علاقه‌مند به مهندسی هوش مصنوعی",
    }
  );
  assert.deepEqual(splitHeroSubtitle("Full-Stack Engineer"), {
    lead: "Full-Stack Engineer",
    highlight: null,
  });
});

test("Hero components - use /images/profile.webp in editorial rectangular frame with reduced-motion support", () => {
  const portraitAssetPath = path.join(process.cwd(), "public/images/profile.webp");
  assert.equal(fs.existsSync(portraitAssetPath), true);

  const portraitSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/HeroPortraitComposition.js"),
    "utf8"
  );
  assert.ok(portraitSrc.includes('src="/images/profile.webp"'));
  assert.ok(portraitSrc.includes("width={1003}"));
  assert.ok(portraitSrc.includes("height={1005}"));
  assert.ok(portraitSrc.includes("object-cover"));
  assert.ok(portraitSrc.includes("rounded-[20px]"));
  assert.ok(portraitSrc.includes("useReducedMotion"));
  assert.equal(portraitSrc.includes("profile1.webp"), false);
  assert.equal(portraitSrc.includes("profile.png"), false);
  assert.equal(portraitSrc.includes("profile.jpg"), false);
  assert.equal(portraitSrc.includes("profile-original"), false);

  const heroSectionSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/HeroSection.js"),
    "utf8"
  );
  const heroMobileSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/HeroMobileView.js"),
    "utf8"
  );

  for (const src of [heroSectionSrc, heroMobileSrc]) {
    assert.ok(src.includes('isEn ? "/en/projects" : "/projects"'));
    assert.ok(src.includes('isEn ? "/en/contact" : "/contact"'));
    assert.ok(src.includes("HeroPortraitComposition"));
    assert.ok(src.includes("whitespace-nowrap"));
    assert.ok(src.includes("\\u00A0"));
    assert.ok(src.includes("font-bold"));
  }
});

test("globals.css - preserves locked Daylight and Nightfall color palettes", () => {
  const css = fs.readFileSync(
    path.join(process.cwd(), "src/app/globals.css"),
    "utf8"
  );
  // Nightfall locked tokens
  assert.ok(css.includes("--background: #0F1B2D;"));
  assert.ok(css.includes("--primary: #B8C4D6;"));
  assert.ok(css.includes("--accent: #37E0D0;"));
  // Daylight locked tokens
  assert.ok(css.includes("--background: #F1ECE3;"));
  assert.ok(css.includes("--primary: #14213D;"));
  assert.ok(css.includes("--accent: #FFB020;"));
});

test("Hero rotating job titles - keeps Full-Stack Developer static and rotates exact 3 titles every 3 seconds", () => {
  const expectedEn = [
    "AI Agent Developer",
    "Website Designer",
    "Generative AI Engineer",
  ];
  assert.deepEqual(en.home.hero.rotatingTitles, expectedEn);
  assert.deepEqual(DEFAULT_ROTATING_JOB_TITLES.en, expectedEn);

  const enRoles = resolveHeroRoles(en.home.hero, null, true);
  assert.equal(enRoles.roleLead, "Full-Stack Developer");
  assert.deepEqual(enRoles.rotatingTitles, expectedEn);

  const faRoles = resolveHeroRoles(fa.home.hero, null, false);
  assert.equal(faRoles.roleLead, "توسعه‌دهنده فول‌استک");
  assert.equal(faRoles.rotatingTitles.length, 3);
  assert.equal(fa.home.hero.subtitle.includes("علاقه‌مند به مهندسی هوش مصنوعی"), false);
  assert.equal(en.home.hero.subtitle.includes("AI Engineering Enthusiast"), false);

  const rotatingSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/RotatingJobTitle.js"),
    "utf8"
  );
  assert.ok(rotatingSrc.includes("JOB_TITLE_ROTATION_INTERVAL_MS = 3000"));
  assert.ok(rotatingSrc.includes("setInterval"));
  assert.ok(rotatingSrc.includes("clearInterval(timer)"));
  assert.ok(rotatingSrc.includes('initial={{ y: "-105%", opacity: 0 }}'));
  assert.ok(rotatingSrc.includes('exit={{ y: "105%", opacity: 0 }}'));
  assert.ok(rotatingSrc.includes('mode="sync"'));
  assert.ok(rotatingSrc.includes("useReducedMotion"));
  assert.ok(rotatingSrc.includes('className="sr-only"'));
  assert.ok(rotatingSrc.includes('aria-hidden="true"'));

  for (const relPath of [
    "src/components/home/HeroSection.js",
    "src/components/home/HeroMobileView.js",
  ]) {
    const src = fs.readFileSync(path.join(process.cwd(), relPath), "utf8");
    assert.ok(src.includes("<RotatingJobTitle"));
    assert.equal(src.includes("AI Engineering Enthusiast"), false);
  }
});
