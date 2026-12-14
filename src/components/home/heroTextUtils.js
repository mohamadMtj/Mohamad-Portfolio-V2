import {
  DEFAULT_ROTATION_INTERVAL_SECONDS,
  INITIAL_HERO_JOB_TITLES,
} from "../../modules/hero/hero.titles.js";

/**
 * Pure text helpers for breaking existing CMS/dictionary Hero headlines and subtitles
 * into balanced editorial lines without altering or inventing copy.
 */

/**
 * Splits a Hero headline into a primary line and an emphasized trailing phrase.
 * Preserves single-word titles cleanly without inventing extra words.
 *
 * @param {string|null|undefined} rawTitle
 * @returns {{ primaryLine: string, accentLine: string|null }}
 */
export function splitHeroHeadline(rawTitle) {
  const clean = typeof rawTitle === "string" ? rawTitle.trim().replace(/\s+/g, " ") : "";
  if (!clean) {
    return { primaryLine: "", accentLine: null };
  }

  const parts = clean.split(" ");
  if (parts.length < 2) {
    return { primaryLine: clean, accentLine: null };
  }

  return {
    primaryLine: parts[0],
    accentLine: parts.slice(1).join(" "),
  };
}

/**
 * Splits a pipe-delimited Hero subtitle into lead and highlighted specialization.
 * Falls back cleanly to a single-segment lead if no separator is present.
 *
 * @param {string|null|undefined} rawSubtitle
 * @returns {{ lead: string, highlight: string|null }}
 */
export function splitHeroSubtitle(rawSubtitle) {
  const clean = typeof rawSubtitle === "string" ? rawSubtitle.trim() : "";
  if (!clean) {
    return { lead: "", highlight: null };
  }

  const pipeIdx = clean.indexOf("|");
  if (pipeIdx === -1) {
    return { lead: clean, highlight: null };
  }

  const lead = clean.slice(0, pipeIdx).trim();
  const highlight = clean.slice(pipeIdx + 1).trim();
  if (!lead || !highlight) {
    return { lead: clean, highlight: null };
  }

  return { lead, highlight };
}

export const DEFAULT_ROTATING_JOB_TITLES = {
  en: [...INITIAL_HERO_JOB_TITLES.locales.en.rotatingTitles],
  fa: [...INITIAL_HERO_JOB_TITLES.locales.fa.rotatingTitles],
};

/**
 * Resolves the static primary role, rotating specialization list, and shared interval
 * from CMS-persisted Hero Job Titles settings (with graceful dictionary/default fallback).
 *
 * @param {Object|null|undefined} hero
 * @param {Object|null|undefined} profile
 * @param {boolean} isEn
 * @param {Object|null|undefined} [heroJobTitles=null]
 * @returns {{ roleLead: string, rotatingTitles: string[], rotationIntervalMs: number }}
 */
export function resolveHeroRoles(hero, profile, isEn, heroJobTitles = null) {
  const loc = isEn ? "en" : "fa";
  const defaultLoc = INITIAL_HERO_JOB_TITLES.locales[loc];

  const cmsLoc = heroJobTitles?.locales?.[loc];
  const rawSeconds = Number(heroJobTitles?.rotationIntervalSeconds);
  const intervalSeconds =
    Number.isFinite(rawSeconds) && rawSeconds >= 1
      ? rawSeconds
      : DEFAULT_ROTATION_INTERVAL_SECONDS;
  const rotationIntervalMs = Math.round(intervalSeconds * 1000);

  if (cmsLoc && typeof cmsLoc.staticTitle === "string" && cmsLoc.staticTitle.trim()) {
    const cmsRotating = Array.isArray(cmsLoc.rotatingTitles)
      ? cmsLoc.rotatingTitles.map((t) => (typeof t === "string" ? t.trim() : "")).filter(Boolean)
      : [];
    return {
      roleLead: cmsLoc.staticTitle.trim(),
      rotatingTitles: cmsRotating.length > 0 ? cmsRotating : [...defaultLoc.rotatingTitles],
      rotationIntervalMs,
    };
  }

  const defaultSubtitle = `${defaultLoc.staticTitle} | ${defaultLoc.rotatingTitles[0]}`;
  const subtitleText = hero?.subtitle || profile?.title || defaultSubtitle;
  const { lead, highlight } = splitHeroSubtitle(subtitleText);

  const dictList = Array.isArray(hero?.rotatingTitles)
    ? hero.rotatingTitles.map((t) => (typeof t === "string" ? t.trim() : "")).filter(Boolean)
    : [];

  if (dictList.length > 0) {
    return { roleLead: lead, rotatingTitles: dictList, rotationIntervalMs };
  }

  const fallbackList = isEn ? DEFAULT_ROTATING_JOB_TITLES.en : DEFAULT_ROTATING_JOB_TITLES.fa;
  if (highlight && !fallbackList.includes(highlight)) {
    return {
      roleLead: lead,
      rotatingTitles: [highlight, ...fallbackList.slice(1)],
      rotationIntervalMs,
    };
  }

  return { roleLead: lead, rotatingTitles: fallbackList, rotationIntervalMs };
}
