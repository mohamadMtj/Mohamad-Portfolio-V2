import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  STATS_COUNT_DURATION_MS,
  easeOutQuart,
  computeAnimatedStatValue,
} from "../src/components/home/aboutStatsUtils.js";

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

test("AboutStatsGrid - implements centered tabular layout, + suffix, hover/focus/tap triggers, and reduced-motion", () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), "src/components/home/AboutStatsGrid.js"),
    "utf8"
  );
  assert.ok(src.includes("tabular-nums"));
  assert.ok(src.includes("+</span>"));
  assert.ok(src.includes("useReducedMotion"));
  assert.ok(src.includes("onPointerEnter"));
  assert.ok(src.includes("onFocus={triggerCountUp}"));
  assert.ok(src.includes("onClick={triggerCountUp}"));
  assert.ok(src.includes("cancelAnimationFrame"));
  assert.ok(src.includes("items-center justify-center"));
});
