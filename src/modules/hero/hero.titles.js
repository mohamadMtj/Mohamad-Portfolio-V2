/**
 * Shared validation, defaults, and normalization helpers for CMS-managed
 * Hero Job Titles (pure JS, safe across Server, Client, and tests).
 */

export const HERO_JOB_TITLES_SETTING_KEY = "hero_job_titles";
export const DEFAULT_ROTATION_INTERVAL_SECONDS = 3;
export const MIN_ROTATION_INTERVAL_SECONDS = 1;
export const MAX_ROTATION_INTERVAL_SECONDS = 60;
export const MAX_ROTATING_TITLES = 12;
export const MAX_HERO_TITLE_LENGTH = 80;

export const INITIAL_HERO_JOB_TITLES = Object.freeze({
  rotationIntervalSeconds: DEFAULT_ROTATION_INTERVAL_SECONDS,
  locales: Object.freeze({
    en: Object.freeze({
      staticTitle: "Full-Stack Developer",
      rotatingTitles: Object.freeze([
        "AI Agent Developer",
        "Website Designer",
        "Generative AI Engineer",
      ]),
    }),
    fa: Object.freeze({
      staticTitle: "توسعه‌دهنده فول‌استک",
      rotatingTitles: Object.freeze([
        "توسعه‌دهنده عامل‌های هوشمند",
        "طراح وب‌سایت",
        "مهندس هوش مصنوعی مولد",
      ]),
    }),
  }),
});

/**
 * Returns a fresh mutable deep clone of the default Hero Job Titles config.
 *
 * @returns {{ rotationIntervalSeconds: number, locales: { fa: { staticTitle: string, rotatingTitles: string[] }, en: { staticTitle: string, rotatingTitles: string[] } } }}
 */
export function cloneInitialHeroJobTitles() {
  return {
    rotationIntervalSeconds: INITIAL_HERO_JOB_TITLES.rotationIntervalSeconds,
    locales: {
      fa: {
        staticTitle: INITIAL_HERO_JOB_TITLES.locales.fa.staticTitle,
        rotatingTitles: [...INITIAL_HERO_JOB_TITLES.locales.fa.rotatingTitles],
      },
      en: {
        staticTitle: INITIAL_HERO_JOB_TITLES.locales.en.staticTitle,
        rotatingTitles: [...INITIAL_HERO_JOB_TITLES.locales.en.rotatingTitles],
      },
    },
  };
}

function normalizeTitleString(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

function normalizeLocaleConfig(rawLocale, fallbackLocale) {
  const staticCandidate = normalizeTitleString(rawLocale?.staticTitle);
  const staticTitle =
    staticCandidate.length > 0 && staticCandidate.length <= MAX_HERO_TITLE_LENGTH
      ? staticCandidate
      : fallbackLocale.staticTitle;

  const list = Array.isArray(rawLocale?.rotatingTitles)
    ? rawLocale.rotatingTitles
        .map(normalizeTitleString)
        .filter((item) => item.length > 0 && item.length <= MAX_HERO_TITLE_LENGTH)
        .slice(0, MAX_ROTATING_TITLES)
    : [];

  return {
    staticTitle,
    rotatingTitles: list.length > 0 ? list : [...fallbackLocale.rotatingTitles],
  };
}

/**
 * Parses a persisted JSON string or object into a safe, complete Hero Job Titles config.
 * Never throws; safely falls back to defaults for missing or invalid fields.
 *
 * @param {string|Object|null|undefined} rawValue
 */
export function parseHeroJobTitlesConfig(rawValue) {
  const defaults = cloneInitialHeroJobTitles();
  if (!rawValue) return defaults;

  let parsed = rawValue;
  if (typeof rawValue === "string") {
    try {
      parsed = JSON.parse(rawValue);
    } catch {
      return defaults;
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return defaults;
  }

  const rawInterval = Number(parsed.rotationIntervalSeconds);
  const rotationIntervalSeconds =
    Number.isFinite(rawInterval) &&
    rawInterval >= MIN_ROTATION_INTERVAL_SECONDS &&
    rawInterval <= MAX_ROTATION_INTERVAL_SECONDS
      ? Math.round(rawInterval * 10) / 10
      : defaults.rotationIntervalSeconds;

  return {
    rotationIntervalSeconds,
    locales: {
      fa: normalizeLocaleConfig(parsed.locales?.fa, defaults.locales.fa),
      en: normalizeLocaleConfig(parsed.locales?.en, defaults.locales.en),
    },
  };
}

function validateLocaleSection(rawSection, code, fieldErrors) {
  const prefix = code;
  if (!rawSection || typeof rawSection !== "object") {
    fieldErrors[`${prefix}_staticTitle`] = "STATIC_TITLE_REQUIRED";
    fieldErrors[`${prefix}_rotatingTitles`] = "ROTATING_TITLES_REQUIRED";
    return null;
  }

  const staticTitle = normalizeTitleString(rawSection.staticTitle);
  if (!staticTitle) {
    fieldErrors[`${prefix}_staticTitle`] = "STATIC_TITLE_REQUIRED";
  } else if (staticTitle.length > MAX_HERO_TITLE_LENGTH) {
    fieldErrors[`${prefix}_staticTitle`] = "TITLE_TOO_LONG";
  }

  if (!Array.isArray(rawSection.rotatingTitles)) {
    fieldErrors[`${prefix}_rotatingTitles`] = "ROTATING_TITLES_REQUIRED";
    return null;
  }

  if (rawSection.rotatingTitles.length === 0) {
    fieldErrors[`${prefix}_rotatingTitles`] = "AT_LEAST_ONE_ROTATING_TITLE_REQUIRED";
    return null;
  }

  if (rawSection.rotatingTitles.length > MAX_ROTATING_TITLES) {
    fieldErrors[`${prefix}_rotatingTitles`] = "TOO_MANY_ROTATING_TITLES";
    return null;
  }

  const cleanedTitles = [];
  for (let i = 0; i < rawSection.rotatingTitles.length; i++) {
    const clean = normalizeTitleString(rawSection.rotatingTitles[i]);
    if (!clean) {
      fieldErrors[`${prefix}_rotatingTitles`] = "EMPTY_ROTATING_TITLE";
      return null;
    }
    if (clean.length > MAX_HERO_TITLE_LENGTH) {
      fieldErrors[`${prefix}_rotatingTitles`] = "TITLE_TOO_LONG";
      return null;
    }
    cleanedTitles.push(clean);
  }

  return {
    staticTitle,
    rotatingTitles: cleanedTitles,
  };
}

/**
 * Strictly validates an Admin CMS Hero Job Titles update payload.
 *
 * @param {any} payload
 * @returns {{ ok: true, data: { rotationIntervalSeconds: number, locales: { fa: Object, en: Object } } } | { ok: false, code: string, message: string, fieldErrors: Record<string, string> }}
 */
export function validateHeroJobTitlesPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "فرمت داده‌های ارسالی نامعتبر است.",
      fieldErrors: { payload: "INVALID_PAYLOAD" },
    };
  }

  const fieldErrors = {};

  const rawInterval = payload.rotationIntervalSeconds;
  const parsedInterval =
    typeof rawInterval === "number"
      ? rawInterval
      : typeof rawInterval === "string" && rawInterval.trim() !== ""
        ? Number(rawInterval.trim())
        : Number.NaN;

  if (
    !Number.isFinite(parsedInterval) ||
    parsedInterval < MIN_ROTATION_INTERVAL_SECONDS ||
    parsedInterval > MAX_ROTATION_INTERVAL_SECONDS
  ) {
    fieldErrors.rotationIntervalSeconds = `INTERVAL_OUT_OF_RANGE_${MIN_ROTATION_INTERVAL_SECONDS}_${MAX_ROTATION_INTERVAL_SECONDS}`;
  }

  const faValidated = validateLocaleSection(payload.locales?.fa, "fa", fieldErrors);
  const enValidated = validateLocaleSection(payload.locales?.en, "en", fieldErrors);

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "لطفاً خطاهای اعتبارسنجی تیترهای شغلی و فاصله چرخش را بررسی کنید.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      rotationIntervalSeconds: Math.round(parsedInterval * 10) / 10,
      locales: {
        fa: faValidated,
        en: enValidated,
      },
    },
  };
}
