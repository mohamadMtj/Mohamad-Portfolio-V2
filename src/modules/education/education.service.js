import {
  isLanguageEnabled,
  findPublishedEducations,
} from "./education.repository.js";
import { resolveMediaUrl } from "@/modules/projects/projects.service.js";

/**
 * Education Service (Business Logic Layer - Server Only)
 * Enforces business rules, locale verification, date serialization,
 * and public DTO normalization.
 */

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
 * Retrieves all published educations for the requested locale,
 * returning a normalized public DTO array.
 *
 * @param {"fa"|"en"} locale - Requested active locale
 * @returns {Promise<Array<Object>>}
 */
export async function getPublishedEducations(locale) {
  if (!locale || (locale !== "fa" && locale !== "en")) {
    return [];
  }

  const localeActive = await isLanguageEnabled(locale);
  if (!localeActive) {
    return [];
  }

  const rawEducations = await findPublishedEducations(locale);
  if (!rawEducations || rawEducations.length === 0) {
    return [];
  }

  const presentLabel = locale === "fa" ? "تاکنون" : "Present";

  return rawEducations
    .map((edu) => {
      const translation = edu.translations?.[0];
      if (!translation) return null;

      const startDateIso = edu.startDate
        ? edu.startDate.toISOString().split("T")[0]
        : null;
      const endDateIso = edu.endDate
        ? edu.endDate.toISOString().split("T")[0]
        : null;

      const datePeriod = formatTimelineDateRange(
        edu.startDate,
        edu.endDate,
        edu.isCurrent,
        locale,
        presentLabel
      );

      const resolvedLogo = resolveMediaUrl(edu.logoAsset, edu.logoUrl);

      return {
        institution: edu.institution,
        degree: translation.degree,
        fieldOfStudy: translation.fieldOfStudy,
        grade: translation.grade || null,
        description: translation.description || null,
        startDate: startDateIso,
        endDate: endDateIso,
        isCurrent: Boolean(edu.isCurrent),
        datePeriod,
        logoUrl: resolvedLogo,
      };
    })
    .filter(Boolean);
}
