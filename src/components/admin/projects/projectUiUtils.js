/**
 * Pure utility functions for the Admin Projects UI.
 * Handles query string generation, multi-language translation status extraction,
 * and pagination math without React dependencies.
 */

const VALID_SORT_FIELDS = ["displayOrder", "createdAt", "updatedAt"];
const VALID_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

/**
 * Builds a sanitized query string for GET /api/admin/projects.
 * Only includes non-default or non-empty values matching the approved API contract.
 *
 * @param {Object} options
 * @param {number} [options.page=1]
 * @param {number} [options.limit=10]
 * @param {string} [options.search]
 * @param {string} [options.categoryId]
 * @param {string} [options.status]
 * @param {boolean|string} [options.isFeatured]
 * @param {string} [options.locale]
 * @param {string} [options.sortBy="displayOrder"]
 * @param {string} [options.sortOrder="asc"]
 * @returns {string} URL search string without leading '?'
 */
export function buildProjectsQueryString(options = {}) {
  const params = new URLSearchParams();

  // 1. Page
  const page = parseInt(options.page, 10);
  if (!isNaN(page) && page > 1) {
    params.set("page", String(page));
  }

  // 2. Limit
  const limit = parseInt(options.limit, 10);
  if (!isNaN(limit) && limit >= 1 && limit <= 50 && limit !== 10) {
    params.set("limit", String(limit));
  }

  // 3. Search
  if (typeof options.search === "string" && options.search.trim()) {
    const trimmed = options.search.trim();
    if (trimmed.length <= 100) {
      params.set("search", trimmed);
    }
  }

  // 4. Category
  if (typeof options.categoryId === "string" && options.categoryId.trim()) {
    params.set("categoryId", options.categoryId.trim());
  }

  // 5. Status
  if (typeof options.status === "string" && VALID_STATUSES.includes(options.status.toUpperCase())) {
    params.set("status", options.status.toUpperCase());
  }

  // 6. Featured
  if (options.isFeatured === true || options.isFeatured === "true") {
    params.set("isFeatured", "true");
  } else if (options.isFeatured === false || options.isFeatured === "false") {
    params.set("isFeatured", "false");
  }

  // 7. Locale
  if (options.locale === "fa" || options.locale === "en") {
    params.set("locale", options.locale);
  }

  // 8. Sort By
  if (options.sortBy && VALID_SORT_FIELDS.includes(options.sortBy) && options.sortBy !== "displayOrder") {
    params.set("sortBy", options.sortBy);
  }

  // 9. Sort Order
  if (options.sortOrder && (options.sortOrder === "asc" || options.sortOrder === "desc") && options.sortOrder !== "asc") {
    params.set("sortOrder", options.sortOrder);
  }

  return params.toString();
}

/**
 * Extracts translation details and publication status for a specific language code.
 * Guarantees that publication status is never assumed to be global across the project.
 *
 * @param {Object} project - Project object from repository / API
 * @param {"fa"|"en"|string} langCode - Language code to inspect
 * @returns {{
 *   exists: boolean,
 *   isTranslated: boolean,
 *   status: string|null,
 *   title: string|null,
 *   shortDescription: string|null
 * }}
 */
export function getTranslationStatus(project, langCode) {
  if (!project || !Array.isArray(project.translations)) {
    return {
      exists: false,
      isTranslated: false,
      status: null,
      title: null,
      shortDescription: null,
    };
  }

  const match = project.translations.find((t) => {
    const code = t.language?.code || t.languageCode || t.lang;
    return code === langCode;
  });

  if (!match) {
    return {
      exists: false,
      isTranslated: false,
      status: null,
      title: null,
      shortDescription: null,
    };
  }

  const hasContent = Boolean(match.title && String(match.title).trim());

  return {
    exists: true,
    isTranslated: hasContent,
    status: match.status || "DRAFT",
    title: match.title ? String(match.title).trim() : null,
    shortDescription: match.shortDescription ? String(match.shortDescription).trim() : null,
  };
}

/**
 * Calculates pagination boundaries and indicators.
 *
 * @param {Object} options
 * @param {number} options.total - Total number of items
 * @param {number} options.page - Current requested page
 * @param {number} options.limit - Number of items per page
 * @returns {{
 *   totalPages: number,
 *   safePage: number,
 *   hasPrev: boolean,
 *   hasNext: boolean,
 *   startItem: number,
 *   endItem: number
 * }}
 */
export function calculatePagination({ total = 0, page = 1, limit = 10 } = {}) {
  const safeTotal = Math.max(0, parseInt(total, 10) || 0);
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeLimit));
  const safePage = Math.min(totalPages, Math.max(1, parseInt(page, 10) || 1));

  const startItem = safeTotal === 0 ? 0 : (safePage - 1) * safeLimit + 1;
  const endItem = Math.min(safeTotal, safePage * safeLimit);

  return {
    totalPages,
    safePage,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
    startItem,
    endItem,
  };
}

/**
 * Resolves the public preview URL for a project translation.
 * Strictly requires PUBLISHED status, a valid slug string, and valid language code.
 * Returns null for any non-published status, missing slug, or invalid input.
 *
 * @param {string} slug - Project slug
 * @param {"fa"|"en"|string} langCode - Language code ("fa" or "en")
 * @param {string} status - Translation status ("PUBLISHED", "DRAFT", "ARCHIVED")
 * @returns {string|null} Relative public preview URL or null
 */
export function getPublicPreviewUrl(slug, langCode, status) {
  if (status !== "PUBLISHED" || !slug || typeof slug !== "string") {
    return null;
  }
  const cleanSlug = slug.trim();
  if (!cleanSlug) return null;
  return langCode === "en" ? `/en/projects/${cleanSlug}` : `/projects/${cleanSlug}`;
}

/**
 * Builds the partial update payload for modifying a single translation status
 * via PUT /api/admin/projects/[id].
 *
 * @param {"fa"|"en"|string} langCode - Language code ("fa" or "en")
 * @param {"DRAFT"|"PUBLISHED"|"ARCHIVED"|string} newStatus - New status value
 * @returns {{ translations: Array<{ languageCode: string, status: string }> }}
 */
export function buildStatusUpdatePayload(langCode, newStatus) {
  return {
    translations: [
      {
        languageCode: langCode,
        status: newStatus,
      },
    ],
  };
}
