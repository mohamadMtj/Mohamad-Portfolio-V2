import { prisma } from "@/lib/prisma";

/**
 * Experience Repository (Data Access Layer - Server Only)
 * Encapsulates relational queries for professional experiences and translations.
 */

/**
 * Verifies whether a language code exists and is enabled in the database.
 *
 * @param {string} locale - Target language code ("fa" | "en")
 * @returns {Promise<boolean>}
 */
export async function isLanguageEnabled(locale) {
  if (!locale || typeof locale !== "string") return false;

  const lang = await prisma.language.findUnique({
    where: {
      code: locale,
      isEnabled: true,
    },
    select: { id: true },
  });

  return Boolean(lang);
}

/**
 * Queries published Experience records for the given locale.
 *
 * Enforces:
 * - Language code matching and enabled status
 * - Translation status === "PUBLISHED"
 * - Selects only matching locale's published translation
 * - Multi-tier deterministic sort: displayOrder ASC -> startDate DESC -> id ASC
 *
 * @param {string} locale - Active language code ("fa" | "en")
 * @returns {Promise<Array<Object>>} Raw database records
 */
export async function findPublishedExperiences(locale) {
  if (!locale || typeof locale !== "string") return [];

  return prisma.experience.findMany({
    where: {
      translations: {
        some: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
      },
    },
    select: {
      id: true,
      company: true,
      companyUrl: true,
      employmentType: true,
      startDate: true,
      endDate: true,
      isCurrent: true,
      displayOrder: true,
      logoUrl: true,
      logoAsset: {
        select: {
          fileUrl: true,
          altText: true,
          fileName: true,
        },
      },
      translations: {
        where: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
        select: {
          position: true,
          location: true,
          description: true,
        },
      },
    },
    orderBy: [
      { displayOrder: "asc" },
      { startDate: "desc" },
      { id: "asc" },
    ],
  });
}
