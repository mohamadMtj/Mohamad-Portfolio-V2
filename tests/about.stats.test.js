import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  STATS_COUNT_DURATION_MS,
  easeOutQuart,
  computeAnimatedStatValue,
} from "../src/components/home/aboutStatsUtils.js";
import {
  localizeAboutLocation,
  resolveAboutFocusPillars,
  splitAboutHeadline,
} from "../src/components/home/aboutEditorialUtils.js";
import { en } from "../src/lib/locales/en.js";
import { fa } from "../src/lib/locales/fa.js";

test("aboutStatsUtils - duration is within 800-1200ms and easeOutQuart stays bounded in [0, 1]", () => {
  assert.ok(STATS_COUNT_DURATION_MS >= 800 && STATS_COUNT_DURATION_MS <= 1200);
  assert.equal(easeOutQuart(0), 0);
  assert.equal(easeOutQuart(1), 1);
  assert.equal(easeOutQuart(1.5), 1);
  assert.equal(easeOutQuart(-0.5), 0);

  let prev = 0;
  for (let p = 0.1; p <= 1; p += 0.1) {
    const cur = easeOutQuart(p);
    assert.ok(cur >= prev && cur <= 1);
    prev = cur;
  }
});

test("aboutStatsUtils - count-up reaches exact CMS targets (1, 7, 10, 4) smoothly", () => {
  for (const target of [1, 7, 10, 4]) {
    assert.equal(computeAnimatedStatValue(target, 0), 0);
    const mid = computeAnimatedStatValue(target, STATS_COUNT_DURATION_MS / 2);
    assert.ok(mid >= 0 && mid <= target);
    assert.equal(computeAnimatedStatValue(target, STATS_COUNT_DURATION_MS), target);
    assert.equal(computeAnimatedStatValue(target, STATS_COUNT_DURATION_MS + 200), target);
  }
  assert.equal(computeAnimatedStatValue(0, 500), 0);
  assert.equal(computeAnimatedStatValue(null, 500), 0);
});

test("aboutEditorialUtils - splits bilingual headlines, localizes known locations, and resolves authentic pillars", () => {
  assert.deepEqual(
    splitAboutHeadline("Software Development, Backend Engineering & Artificial Intelligence", false),
    {
      leadLine: "Software Development, Backend Engineering",
      accentLine: "& Artificial Intelligence",
    }
  );
  assert.deepEqual(
    splitAboutHeadline("توسعه نرم‌افزار، مهندسی بک‌اند و هوش مصنوعی", true),
    {
      leadLine: "توسعه نرم‌افزار، مهندسی بک‌اند",
      accentLine: "و هوش مصنوعی",
    }
  );

  assert.equal(localizeAboutLocation("Gorgan", true), "گرگان، ایران");
  assert.equal(localizeAboutLocation("Gorgan", false), "Gorgan, Iran");
  assert.equal(localizeAboutLocation("Berlin", false), "Berlin");
  assert.equal(localizeAboutLocation("", false), null);

  const enPillars = resolveAboutFocusPillars(en.home.about, false);
  const faPillars = resolveAboutFocusPillars(fa.home.about, true);
  assert.equal(enPillars.length, 3);
  assert.equal(faPillars.length, 3);
  assert.equal(enPillars[0].index, "01");
  assert.equal(faPillars[0].index, "۰۱");
});

test("AboutStatsGrid - implements prominent unboxed editorial metrics with lining numerals and reduced motion", () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/AboutStatsGrid.js"),
    "utf8"
  );
  assert.ok(src.includes("<dl"));
  assert.ok(src.includes("<dt"));
  assert.ok(src.includes("<dd"));
  assert.ok(src.includes("tabular-nums"));
  assert.ok(src.includes("useReducedMotion"));
  assert.ok(src.includes("IntersectionObserver"));
  assert.ok(src.includes("cancelAnimationFrame"));
  assert.equal(src.includes("<button"), false, "metrics must not render misleading <button> cards");
  assert.equal(src.includes("font-editorial"), false, "metrics should use lining numerals, not oldstyle serif");
});

test("AboutTypographicMotif - renders MTJ typographic sculpture without portrait images and honors reduced motion", () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/AboutTypographicMotif.js"),
    "utf8"
  );
  assert.ok(src.includes("MTJ"));
  assert.ok(src.includes("useReducedMotion"));
  assert.ok(src.includes("pathLength"));
  assert.equal(src.includes("<img"), false, "About section must not render portrait images");
  assert.equal(src.includes("profile.webp"), false);
});

test("AboutSection - implements Creative Editorial composition without cards, portraits, availability status, or low-contrast accent text", () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/AboutSection.js"),
    "utf8"
  );
  assert.ok(src.includes("AboutHairlineReveal"));
  assert.ok(src.includes("AboutTypographicMotif"));
  assert.ok(src.includes("AboutStatsGrid"));
  assert.ok(src.includes("[overflow-wrap:anywhere]"));
  assert.ok(src.includes("برای ارتباط مستقیم ایمیل بزنید"));
  assert.ok(src.includes("Send a direct email"));
  assert.ok(src.includes("buildGmailComposeUrl"));
  assert.ok(src.includes("aria-label="));
  assert.equal(src.includes("<img"), false);
  assert.equal(src.includes("Image"), false);
  assert.equal(src.includes("isAvailableForHire"), false, "must not display Available for Work status");
  assert.equal(src.includes("Available for Work"), false);
  assert.equal(src.includes("break-all"), false, "email must not break mid-word");
  assert.equal(src.includes("truncate"), false, "content must not truncate");
  assert.equal(src.includes("text-accent"), false, "Daylight contrast forbids small text/icons in text-accent");
});
