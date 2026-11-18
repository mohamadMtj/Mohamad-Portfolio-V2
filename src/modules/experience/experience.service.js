import {
  isLanguageEnabled,
  findPublishedExperiences,
} from "./experience.repository.js";
import {
  validatePublicMediaUrl,
  resolveMediaUrl,
} from "@/modules/projects/projects.service.js";

/**
 * Experience Service (Business Logic Layer - Server Only)
 * Enforces business rules, locale verification, date serialization,
 * employment type normalization, and public DTO normalization.
 */

const CANONICAL_EMPLOYMENT_MAP = {
  "full-time": "full-time",
  fulltime: "full-time",
  "تمام-وقت": "full-time",
  "تمام‌وقت": "full-time",

  "part-time": "part-time",
  parttime: "part-time",
  "پاره-وقت": "part-time",
  "پاره‌وقت": "part-time",

  contract: "contract",
  قراردادی: "contract",

  freelance: "freelance",
  "پروژه-ای": "freelance",
  "پروژه‌ای": "freelance",

  internship: "internship",
  intern: "internship",
  کارآموزی: "internship",

  remote: "remote",
  دورکاری: "remote",
};

export const EMPLOYMENT_TYPE_LABELS = {
  fa: {
    "full-time": "تمام‌وقت",
    "part-time": "پاره‌وقت",
    contract: "قراردادی",
    freelance: "پروژه‌ای",
    internship: "کارآموزی",
    remote: "دورکاری",
  },
  en: {
    "full-time": "Full-time",
    "part-time": "Part-time",
    contract: "Contract",
    freelance: "Freelance",
    internship: "Internship",
    remote: "Remote",
  },
};

/**
 * Normalizes an arbitrary employment type string into a canonical token.
 * Returns null if the input is invalid or unknown.
 *
 * @param {any} rawType
 * @returns {string|null}
 */
export function normalizeEmploymentType(rawType) {
  if (!rawType || typeof rawType !== "string") return null;
  const normalized = rawType.trim().toLowerCase().replace(/[_\s-]+/g, "-");
  return CANONICAL_EMPLOYMENT_MAP[normalized] || null;
}

/**
 * Returns a localized label for a known employment type.
 *
 * @param {any} rawType
 * @param {"fa"|"en"} [locale="fa"]
 * @returns {string|null}
 */
export function getLocalizedEmploymentType(rawType, locale = "fa") {
  const canonical = normalizeEmploymentType(rawType);
  if (!canonical) return null;
  const lang = locale === "en" ? "en" : "fa";
  return EMPLOYMENT_TYPE_LABELS[lang]?.[canonical] || null;
}

/**
 * Formats a start and end date pair into a localized timeline date range.
 *
 * @param {Date|string} startDate
 * @param {Date|string|null} endDate
 * @param {boolean} isCurrent
 * @param {"fa"|"en"} [locale="fa"]
 * @param {string|null} [presentLabel=null]
 * @returns {string|null}
 */
export function formatTimelineDateRange(
  startDate,
  endDate,
  isCurrent,
  locale = "fa",
  presentLabel = null
) {
  if (!startDate) return null;

  const defaultPresent = locale === "fa" ? "تاکنون" : "Present";
  const label = presentLabel || defaultPresent;
  const intlLocale = locale === "fa" ? "fa-IR-u-ca-persian" : "en-US";

  try {
    const startObj =
      typeof startDate === "string" ? new Date(startDate) : startDate;
    if (isNaN(startObj.getTime())) return null;

    const formatter = new Intl.DateTimeFormat(intlLocale, {
      timeZone: "UTC",
      year: "numeric",
      month: "short",
    });

    const startStr = formatter.format(startObj);

    if (isCurrent || !endDate) {
      return `${startStr} — ${label}`;
    }

    const endObj = typeof endDate === "string" ? new Date(endDate) : endDate;
    if (isNaN(endObj.getTime())) {
      return `${startStr} — ${label}`;
    }

    const endStr = formatter.format(endObj);
    return `${startStr} — ${endStr}`;
  } catch {
    return null;
  }
}

/**
 * Retrieves all published experiences for the requested locale,
 * returning a normalized public DTO array.
 *
 * @param {"fa"|"en"} locale - Requested active locale
 * @returns {Promise<Array<Object>>}
 */
export async function getPublishedExperiences(locale) {
  if (!locale || (locale !== "fa" && locale !== "en")) {
    return [];
  }

  const localeActive = await isLanguageEnabled(locale);
  if (!localeActive) {
    return [];
  }

  const rawExperiences = await findPublishedExperiences(locale);
  if (!rawExperiences || rawExperiences.length === 0) {
    return [];
  }

  const presentLabel = locale === "fa" ? "تاکنون" : "Present";

  return rawExperiences
    .map((exp) => {
      const translation = exp.translations?.[0];
      if (!translation) return null;

      const startDateIso = exp.startDate
        ? exp.startDate.toISOString().split("T")[0]
        : null;
      const endDateIso = exp.endDate
        ? exp.endDate.toISOString().split("T")[0]
        : null;

      const datePeriod = formatTimelineDateRange(
        exp.startDate,
        exp.endDate,
        exp.isCurrent,
        locale,
        presentLabel
      );

      const resolvedLogo = resolveMediaUrl(exp.logoAsset, exp.logoUrl);
      const companyUrl = validatePublicMediaUrl(exp.companyUrl);
      const employmentType = normalizeEmploymentType(exp.employmentType);
      const employmentTypeLabel = getLocalizedEmploymentType(
        exp.employmentType,
        locale
      );

      return {
        company: exp.company,
        companyUrl,
        position: translation.position,
        location: translation.location || null,
        description: translation.description || null,
        employmentType,
        employmentTypeLabel,
        startDate: startDateIso,
        endDate: endDateIso,
        isCurrent: Boolean(exp.isCurrent),
        datePeriod,
        logoUrl: resolvedLogo,
      };
    })
    .filter(Boolean);
}
