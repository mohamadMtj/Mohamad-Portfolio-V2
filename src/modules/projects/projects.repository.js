import { prisma } from "../../lib/prisma.js";

/**
 * Projects Repository (Data Access Layer - Server Only)
 * Encapsulates all relational Prisma queries for public projects.
 */

/**
 * Shared selection criteria for public project listings (card and grid views).
 * Eagerly selects required relations in a single relational query to eliminate N+1 overhead.
 *
 * @param {string} locale - Active language code ("fa" | "en")
 * @returns {Object} Prisma select clause
 */
function getPublicProjectListSelect(locale) {
  return {
    id: true,
    slug: true,
    featuredImageUrl: true,
    demoUrl: true,
    githubUrl: true,
    isFeatured: true,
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
        status: true,
      },
    },
    technologies: {
      orderBy: { displayOrder: "asc" },
      select: {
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
  };
}

/**
 * Deterministic multi-column ordering for public project listings.
 */
const PUBLIC_PROJECT_ORDER_BY = [
  { displayOrder: "asc" },
  { createdAt: "asc" },
  { id: "asc" },
];

/**
 * Verifies whether a language code exists and is enabled.
 *
 * @param {string} locale
 * @param {import("@prisma/client").PrismaClient} [tx=prisma]
 * @returns {Promise<boolean>}
 */
export async function isLanguageEnabled(locale, tx = prisma) {
  if (!locale || typeof locale !== "string") return false;
  const lang = await tx.language.findUnique({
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
 * @param {import("@prisma/client").PrismaClient} [tx=prisma]
 * @returns {Promise<Object|null>}
 */
export async function findProjectBySlug(slug, locale, tx = prisma) {
  if (!slug || !locale) return null;

  return tx.project.findFirst({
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
 * @param {import("@prisma/client").PrismaClient} [tx=prisma]
 * @returns {Promise<boolean>}
 */
export async function hasPublishedTranslationInLocale(slug, targetLocale, tx = prisma) {
  if (!slug || !targetLocale) return false;

  const count = await tx.projectTranslation.count({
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
 * @param {import("@prisma/client").PrismaClient} [tx=prisma]
 * @returns {Promise<Array<{slug: string, translations: Array<{title: string}>}>>}
 */
export async function getPublishedProjectSlugsAndTitles(locale, tx = prisma) {
  if (!locale) return [];

  return tx.project.findMany({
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
    orderBy: PUBLIC_PROJECT_ORDER_BY,
  });
}

/**
 * Retrieves all published projects for the requested locale.
 * Excludes projects without a PUBLISHED translation in this locale.
 * Persian and English publication statuses remain strictly independent.
 * Uses deterministic ordering: displayOrder asc, createdAt asc, id asc.
 *
 * @param {"fa"|"en"} locale - Active language code
 * @param {import("@prisma/client").PrismaClient} [tx=prisma]
 * @returns {Promise<Array<Object>>}
 */
export async function findPublishedProjects(locale, tx = prisma) {
  if (!locale || typeof locale !== "string" || (locale !== "fa" && locale !== "en")) {
    return [];
  }

  const enabled = await isLanguageEnabled(locale, tx);
  if (!enabled) {
    return [];
  }

  return tx.project.findMany({
    where: {
      translations: {
        some: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
      },
    },
    select: getPublicProjectListSelect(locale),
    orderBy: PUBLIC_PROJECT_ORDER_BY,
  });
}

/**
 * Retrieves featured published projects for the homepage.
 * Returns only projects marked as isFeatured with a PUBLISHED translation in this locale.
 * Applies a bounded limit (default: 3, max: 50).
 * Deterministic ordering: displayOrder asc, createdAt asc, id asc.
 *
 * @param {"fa"|"en"} locale - Active language code
 * @param {number} [limit=3] - Maximum projects to return
 * @param {import("@prisma/client").PrismaClient} [tx=prisma]
 * @returns {Promise<Array<Object>>}
 */
export async function findFeaturedProjects(locale, limit = 3, tx = prisma) {
  if (!locale || typeof locale !== "string" || (locale !== "fa" && locale !== "en")) {
    return [];
  }

  const enabled = await isLanguageEnabled(locale, tx);
  if (!enabled) {
    return [];
  }

  let safeLimit = 3;
  if (limit !== undefined && limit !== null) {
    const parsed = parseInt(limit, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      safeLimit = Math.min(parsed, 50);
    }
  }

  return tx.project.findMany({
    where: {
      isFeatured: true,
      translations: {
        some: {
          language: { code: locale, isEnabled: true },
          status: "PUBLISHED",
        },
      },
    },
    take: safeLimit,
    select: getPublicProjectListSelect(locale),
    orderBy: PUBLIC_PROJECT_ORDER_BY,
  });
}

export const projectsRepository = {
  isLanguageEnabled,
  findProjectBySlug,
  hasPublishedTranslationInLocale,
  getPublishedProjectSlugsAndTitles,
  findPublishedProjects,
  findFeaturedProjects,
};
