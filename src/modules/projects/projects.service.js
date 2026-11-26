import {
  isLanguageEnabled,
  findProjectBySlug,
  hasPublishedTranslationInLocale,
  getPublishedProjectSlugsAndTitles,
  findPublishedProjects,
  findFeaturedProjects,
  projectsRepository,
} from "./projects.repository.js";

/**
 * Projects Service (Business Logic Layer - Server Only)
 * Enforces business rules, Media Source Precedence, URL validation,
 * alternate locale resolution, and public DTO normalization.
 */

const APPROVED_PUBLIC_PATH_PREFIXES = [
  "/uploads/",
  "/images/",
  "/media/",
  "/assets/",
  "/static/",
];

/**
 * Validates whether an image or link URL is safe for public exposure.
 *
 * Rejects:
 * - Windows/Unix filesystem paths (C:\, /var/, /etc/)
 * - Protocol-relative URLs (//example.com)
 * - Non-HTTP schemes (javascript:, data:, file:)
 * - Credentials in URLs (user:pass@host)
 * - Path traversal (..)
 *
 * @param {string|null|undefined} rawUrl
 * @returns {string|null} - Sanitized URL or null
 */
export function validatePublicMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;

  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject path traversal, encoded traversal, or backslashes
  if (
    trimmed.includes("..") ||
    trimmed.includes("%2e") ||
    trimmed.includes("%2E") ||
    trimmed.includes("\\")
  ) {
    return null;
  }

  // Reject protocol-relative URLs
  if (trimmed.startsWith("//")) {
    return null;
  }

  // Check approved public relative paths
  if (trimmed.startsWith("/")) {
    const isApprovedPrefix = APPROVED_PUBLIC_PATH_PREFIXES.some((prefix) =>
      trimmed.startsWith(prefix)
    );
    if (!isApprovedPrefix) {
      return null;
    }
    // Validate characters in path (no double slashes, no control characters)
    if (trimmed.includes("//") || /[\s<>"']/.test(trimmed)) {
      return null;
    }
    return trimmed;
  }

  // Check absolute URLs via URL parser
  try {
    const parsed = new URL(trimmed);

    // Strictly enforce HTTP/HTTPS
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    // Reject URLs with embedded credentials
    if (parsed.username || parsed.password) {
      return null;
    }

    // Require valid hostname
    if (!parsed.hostname || parsed.hostname.length < 3) {
      return null;
    }

    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Resolves media source precedence for a project or gallery item.
 * Precedence: Local MediaAsset -> External URL -> null.
 *
 * @param {Object|null} mediaAsset - Relational MediaAsset object
 * @param {string|null} externalUrl - Direct fallback URL
 * @returns {string|null}
 */
export function resolveMediaUrl(mediaAsset, externalUrl) {
  if (mediaAsset?.fileUrl) {
    const validLocal = validatePublicMediaUrl(mediaAsset.fileUrl);
    if (validLocal) return validLocal;
  }

  if (externalUrl) {
    const validExternal = validatePublicMediaUrl(externalUrl);
    if (validExternal) return validExternal;
  }

  return null;
}

/**
 * Retrieves a published project by slug and locale, returning a normalized public DTO.
 *
 * @param {string} slug - Project slug
 * @param {string} locale - Requested locale ("fa" | "en")
 * @returns {Promise<Object|null>} - Normalized public DTO or null
 */
export async function getProjectDetail(slug, locale) {
  if (!slug || !locale || (locale !== "fa" && locale !== "en")) {
    return null;
  }

  // Verify the requested locale is enabled
  const localeActive = await isLanguageEnabled(locale);
  if (!localeActive) {
    return null;
  }

  // Fetch project with requested published translation
  const project = await findProjectBySlug(slug, locale);
  if (!project) {
    return null;
  }

  const translation = project.translations?.[0];
  if (!translation || translation.status !== "PUBLISHED") {
    return null;
  }

  // Resolve Cover Image via Media Source Precedence
  const resolvedCoverUrl = resolveMediaUrl(
    project.featuredImageAsset,
    project.featuredImageUrl
  );
  const coverImage = resolvedCoverUrl
    ? {
        url: resolvedCoverUrl,
        altText: project.featuredImageAsset?.altText || translation.title,
      }
    : null;

  // Resolve Category Translation
  const categoryTranslation = project.category?.translations?.[0];
  const category =
    categoryTranslation && project.category?.slug
      ? {
          name: categoryTranslation.name,
          slug: project.category.slug,
        }
      : null;

  // Resolve Technologies
  const technologies = (project.technologies || [])
    .map((pt) => pt.technology)
    .filter(Boolean)
    .map((tech) => ({
      name: tech.name,
      slug: tech.slug,
      icon: tech.icon || null,
    }));

  // Resolve Gallery Images
  const gallery = (project.images || [])
    .map((img) => {
      const url = resolveMediaUrl(img.mediaAsset, img.imageUrl);
      if (!url) return null;
      return {
        url,
        altText: img.mediaAsset?.altText || img.caption || translation.title,
        caption: img.caption || null,
        displayOrder: img.displayOrder,
      };
    })
    .filter(Boolean);

  // Resolve External Links
  const demoUrl = validatePublicMediaUrl(project.demoUrl);
  const githubUrl = validatePublicMediaUrl(project.githubUrl);

  // Resolve Adjacent Projects (Previous / Next)
  const allPublished = await getPublishedProjectSlugsAndTitles(locale);
  const currentIndex = allPublished.findIndex((p) => p.slug === slug);

  const previousProject =
    currentIndex > 0
      ? {
          slug: allPublished[currentIndex - 1].slug,
          title:
            allPublished[currentIndex - 1].translations?.[0]?.title ||
            allPublished[currentIndex - 1].slug,
        }
      : null;

  const nextProject =
    currentIndex >= 0 && currentIndex < allPublished.length - 1
      ? {
          slug: allPublished[currentIndex + 1].slug,
          title:
            allPublished[currentIndex + 1].translations?.[0]?.title ||
            allPublished[currentIndex + 1].slug,
        }
      : null;

  // Resolve Alternate Locale URL
  const targetLocale = locale === "fa" ? "en" : "fa";
  const targetEnabled = await isLanguageEnabled(targetLocale);
  let alternateLocaleUrl = null;

  if (targetEnabled) {
    const hasTargetTranslation = await hasPublishedTranslationInLocale(
      slug,
      targetLocale
    );
    if (hasTargetTranslation) {
      alternateLocaleUrl =
        targetLocale === "en" ? `/en/projects/${slug}` : `/projects/${slug}`;
    } else {
      alternateLocaleUrl =
        targetLocale === "en" ? "/en/projects" : "/projects";
    }
  }

  // Format Dates
  const startDate = project.startDate
    ? project.startDate.toISOString().split("T")[0]
    : null;
  const endDate = project.endDate
    ? project.endDate.toISOString().split("T")[0]
    : null;

  // Return Normalized Public DTO (Zero database IDs, zero private metadata)
  return {
    slug: project.slug,
    title: translation.title,
    shortDescription: translation.shortDescription,
    fullContent: translation.fullContent || null,
    coverImage,
    category,
    technologies,
    gallery,
    demoUrl,
    githubUrl,
    startDate,
    endDate,
    previousProject,
    nextProject,
    alternateLocaleUrl,
  };
}

/**
 * Normalizes a repository project record into a clean public project card/listing DTO.
 * Strips internal database IDs, audit metadata, and private timestamps.
 * Enforces Media Source Precedence and sanitizes public URLs.
 *
 * @param {Object} project - Raw project record from repository query
 * @returns {Object|null} - Normalized public DTO or null if translation is missing/invalid
 */
export function normalizePublicProject(project) {
  if (!project || typeof project !== "object") return null;

  const translation = project.translations?.[0];
  if (!translation || !translation.title || translation.status !== "PUBLISHED") {
    return null;
  }

  // Resolve Cover Image via Media Source Precedence
  const resolvedCoverUrl = resolveMediaUrl(
    project.featuredImageAsset,
    project.featuredImageUrl
  );
  const coverImage = resolvedCoverUrl
    ? {
        url: resolvedCoverUrl,
        altText: project.featuredImageAsset?.altText || translation.title || null,
      }
    : null;

  // Resolve Category Translation
  const categoryTranslation = project.category?.translations?.[0];
  const category =
    categoryTranslation && project.category?.slug
      ? {
          name: categoryTranslation.name,
          slug: project.category.slug,
        }
      : null;

  // Resolve Technologies
  const technologies = (project.technologies || [])
    .map((pt) => pt.technology)
    .filter(Boolean)
    .map((tech) => ({
      name: tech.name,
      slug: tech.slug,
      icon: tech.icon || null,
    }));

  // Resolve & Sanitize External Links
  const demoUrl = validatePublicMediaUrl(project.demoUrl);
  const githubUrl = validatePublicMediaUrl(project.githubUrl);

  return {
    slug: project.slug,
    title: translation.title,
    shortDescription: translation.shortDescription || "",
    coverImage,
    category,
    technologies,
    demoUrl,
    githubUrl,
    isFeatured: Boolean(project.isFeatured),
    displayOrder:
      typeof project.displayOrder === "number" ? project.displayOrder : 0,
  };
}

/**
 * Retrieves all published projects for the requested locale as normalized public DTOs.
 * Returns an empty array for invalid or disabled locales.
 *
 * @param {"fa"|"en"} locale - Active language code
 * @param {Object} [repo=projectsRepository] - Repository implementation dependency
 * @returns {Promise<Array<Object>>}
 */
export async function getPublishedProjects(locale, repo = projectsRepository) {
  if (!locale || (locale !== "fa" && locale !== "en")) {
    return [];
  }

  const rawProjects = await repo.findPublishedProjects(locale);
  if (!Array.isArray(rawProjects) || rawProjects.length === 0) {
    return [];
  }

  return rawProjects
    .map(normalizePublicProject)
    .filter(Boolean);
}

/**
 * Retrieves featured published projects for the homepage as normalized public DTOs.
 * Returns an empty array for invalid or disabled locales.
 *
 * @param {"fa"|"en"} locale - Active language code
 * @param {number} [limit=3] - Maximum number of projects to return (1-50)
 * @param {Object} [repo=projectsRepository] - Repository implementation dependency
 * @returns {Promise<Array<Object>>}
 */
export async function getFeaturedProjects(locale, limit = 3, repo = projectsRepository) {
  if (!locale || (locale !== "fa" && locale !== "en")) {
    return [];
  }

  const rawProjects = await repo.findFeaturedProjects(locale, limit);
  if (!Array.isArray(rawProjects) || rawProjects.length === 0) {
    return [];
  }

  return rawProjects
    .map(normalizePublicProject)
    .filter(Boolean);
}

export const projectsService = {
  validatePublicMediaUrl,
  resolveMediaUrl,
  getProjectDetail,
  normalizePublicProject,
  getPublishedProjects,
  getFeaturedProjects,
};
