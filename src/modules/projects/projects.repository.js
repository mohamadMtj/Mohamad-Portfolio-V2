import { prisma } from "@/lib/prisma";

/**
 * Projects Repository (Data Access Layer - Server Only)
 * Encapsulates all relational Prisma queries for projects.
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
 * Finds a project by slug with its published translation for the requested locale.
 *
 * @param {string} slug - Project slug
 * @param {string} locale - Active language code ("fa" | "en")
 * @returns {Promise<Object|null>}
 */
export async function findProjectBySlug(slug, locale) {
  if (!slug || !locale) return null;

  return prisma.project.findFirst({
    where: {
      slug,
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
      featuredImageUrl: true,
      demoUrl: true,
      githubUrl: true,
      displayOrder: true,
      startDate: true,
      endDate: true,
      createdAt: true,
      featuredImageAsset: {
        select: {
          fileUrl: true,
          altText: true,
          fileName: true,
        },
      },
      category: {
        select: {
          slug: true,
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
        },
      },
      translations: {
        where: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
        select: {
          title: true,
          shortDescription: true,
          fullContent: true,
          status: true,
        },
      },
      technologies: {
        orderBy: { displayOrder: "asc" },
        select: {
          technology: {
            select: {
              name: true,
              slug: true,
              icon: true,
            },
          },
        },
      },
      images: {
        orderBy: [
          { displayOrder: "asc" },
          { id: "asc" },
        ],
        select: {
          id: true,
          imageUrl: true,
          caption: true,
          displayOrder: true,
          mediaAsset: {
            select: {
              fileUrl: true,
              altText: true,
            },
          },
        },
      },
    },
  });
}

/**
 * Checks if a project has a PUBLISHED translation in the specified target locale.
 *
 * @param {string} slug - Project slug
 * @param {string} targetLocale - Target language code
 * @returns {Promise<boolean>}
 */
export async function hasPublishedTranslationInLocale(slug, targetLocale) {
  if (!slug || !targetLocale) return false;

  const count = await prisma.projectTranslation.count({
    where: {
      project: { slug },
      language: { code: targetLocale, isEnabled: true },
      status: "PUBLISHED",
    },
  });

  return count > 0;
}

/**
 * Fetches ordered list of published project slugs and titles for navigation.
 *
 * @param {string} locale - Active language code
 * @returns {Promise<Array<{slug: string, translations: Array<{title: string}>}>>}
 */
export async function getPublishedProjectSlugsAndTitles(locale) {
  if (!locale) return [];

  return prisma.project.findMany({
    where: {
      translations: {
        some: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
      },
    },
    select: {
      slug: true,
      translations: {
        where: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
        select: {
          title: true,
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
