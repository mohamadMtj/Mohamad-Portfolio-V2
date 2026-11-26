import { prisma } from "@/lib/prisma";

/**
 * Skills Repository (Data Access Layer - Server Only)
 * Encapsulates all relational Prisma queries for skills and skill categories.
 */

/**
 * Verifies whether a language code exists and is enabled.
 *
 * @param {string} locale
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
 * Finds all skill categories having published translations for the requested locale,
 * including their child skills and optional technology relations.
 *
 * Enforces:
 * - Language code matching and enabled status
 * - Category translation status === PUBLISHED
 * - Multi-tier deterministic ordering
 *
 * @param {string} locale - Active language code ("fa" | "en")
 * @returns {Promise<Array<Object>>}
 */
export async function findPublishedSkillCategoriesWithSkills(locale) {
  if (!locale || typeof locale !== "string") return [];

  return prisma.skillCategory.findMany({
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
      slug: true,
      displayOrder: true,
      translations: {
        where: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
        select: {
          name: true,
          description: true,
        },
      },
      skills: {
        orderBy: [
          { displayOrder: "asc" },
          { name: "asc" },
          { id: "asc" },
        ],
        select: {
          name: true,
          proficiency: true,
          icon: true,
          isFeatured: true,
          displayOrder: true,
          technology: {
            select: {
              name: true,
              slug: true,
              icon: true,
            },
          },
        },
      },
    },
    orderBy: [
      { displayOrder: "asc" },
      { createdAt: "asc" },
      { id: "asc" },
    ],
  });
}

/**
 * Queries all configured public Technology records ordered alphabetically by name.
 * Excludes internal database IDs.
 *
 * @returns {Promise<Array<{name: string, slug: string, icon: string|null, category: string|null}>>}
 */
export async function findPublicTechnologies() {
  return prisma.technology.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      name: true,
      slug: true,
      icon: true,
      category: true,
    },
  });
}
