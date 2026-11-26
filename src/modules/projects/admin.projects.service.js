import { adminProjectsRepository } from "./admin.projects.repository.js";

/**
 * Admin Projects Service (Business Logic Layer - Server Only)
 * Enforces validation, slug uniqueness, URL safety, independent translation lifecycles,
 * and atomic ActivityLog recording for CMS operations.
 */

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];
export const APPROVED_MEDIA_PATH_PREFIXES = [
  "/uploads/",
  "/images/",
  "/media/",
  "/assets/",
  "/static/",
];

/**
 * Validates a project slug format.
 * - Lowercase alphanumeric with hyphens
 * - No leading, trailing, or consecutive hyphens
 * - Length between 3 and 100 characters
 *
 * @param {string} slug
 * @returns {boolean}
 */
export function isValidSlug(slug) {
  if (typeof slug !== "string") return false;
  const trimmed = slug.trim();
  if (trimmed.length < 3 || trimmed.length > 100) return false;
  return SLUG_REGEX.test(trimmed);
}

/**
 * Dedicated External Navigation URL Validator (for demoUrl, githubUrl).
 *
 * Enforces:
 * - Scheme must be strictly http: or https:
 * - Strictly rejects embedded credentials (user:pass@host)
 * - Requires a valid hostname (at least 3 chars, contains a dot or equals localhost)
 * - Rejects non-HTTP schemes (ftp:, javascript:, data:, file:)
 * - Rejects backslashes and path traversal tokens
 *
 * NOTE: Does NOT enforce local media path prefixes (/uploads/, /images/),
 * which belong exclusively to validatePublicMediaUrl.
 *
 * @param {string|null|undefined} rawUrl
 * @returns {{valid: boolean, url: string|null, error?: string}}
 */
export function validateExternalUrl(rawUrl) {
  if (rawUrl === null || rawUrl === undefined || rawUrl === "") {
    return { valid: true, url: null };
  }

  if (typeof rawUrl !== "string") {
    return { valid: false, url: null, error: "INVALID_TYPE" };
  }

  const trimmed = rawUrl.trim();
  if (trimmed === "") {
    return { valid: true, url: null };
  }

  // Reject path traversal, backslashes, or control characters
  if (
    trimmed.includes("..") ||
    trimmed.includes("%2e") ||
    trimmed.includes("%2E") ||
    trimmed.includes("\\") ||
    /[\s<>"']/.test(trimmed)
  ) {
    return { valid: false, url: null, error: "INVALID_CHARACTERS" };
  }

  try {
    const parsed = new URL(trimmed);

    // Strictly enforce HTTP or HTTPS protocol
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, url: null, error: "INVALID_PROTOCOL" };
    }

    // Strictly reject embedded credentials
    if (parsed.username || parsed.password) {
      return { valid: false, url: null, error: "CREDENTIALS_NOT_ALLOWED" };
    }

    // Require valid hostname
    if (!parsed.hostname || parsed.hostname.length < 3) {
      return { valid: false, url: null, error: "INVALID_HOSTNAME" };
    }

    // Require at least one dot in hostname (or localhost)
    if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") {
      return { valid: false, url: null, error: "INVALID_HOSTNAME" };
    }

    return { valid: true, url: parsed.href };
  } catch {
    return { valid: false, url: null, error: "MALFORMED_URL" };
  }
}

/**
 * Validator for `featuredImageUrl` (cover image URL field).
 * Accepts empty/null values, approved local relative media paths
 * (/uploads/, /images/, /media/, /assets/, /static/), and safe http(s) URLs.
 * Explicitly rejects javascript:/data:/file: schemes, credentials, Windows/arbitrary
 * local filesystem paths, protocol-relative URLs, backslashes, and traversal tokens.
 *
 * @param {string|null|undefined} rawUrl
 * @returns {{valid: boolean, url: string|null, error?: string}}
 */
export function validateFeaturedImageUrl(rawUrl) {
  if (rawUrl === null || rawUrl === undefined || rawUrl === "") {
    return { valid: true, url: null };
  }

  if (typeof rawUrl !== "string") {
    return { valid: false, url: null, error: "INVALID_TYPE" };
  }

  const trimmed = rawUrl.trim();
  if (trimmed === "") {
    return { valid: true, url: null };
  }

  if (
    trimmed.includes("..") ||
    trimmed.includes("%2e") ||
    trimmed.includes("%2E") ||
    trimmed.includes("\\") ||
    /[\x00-\x1f\x7f\s<>"']/.test(trimmed)
  ) {
    return { valid: false, url: null, error: "INVALID_CHARACTERS" };
  }

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//")) {
      return { valid: false, url: null, error: "INVALID_PROTOCOL" };
    }
    if (trimmed.includes("//")) {
      return { valid: false, url: null, error: "INVALID_CHARACTERS" };
    }
    const isApprovedLocalPath = APPROVED_MEDIA_PATH_PREFIXES.some(
      (prefix) => trimmed.startsWith(prefix) && trimmed.length > prefix.length
    );
    if (!isApprovedLocalPath) {
      return { valid: false, url: null, error: "UNSUPPORTED_MEDIA_PATH" };
    }
    return { valid: true, url: trimmed };
  }

  return validateExternalUrl(trimmed);
}

/**
 * Validates and formats start and end dates.
 *
 * @param {string|Date|null|undefined} startRaw
 * @param {string|Date|null|undefined} endRaw
 * @returns {{valid: boolean, startDate: Date|null, endDate: Date|null, error?: string}}
 */
export function validateDateRange(startRaw, endRaw) {
  let startDate = null;
  let endDate = null;

  if (startRaw) {
    const parsedStart = new Date(startRaw);
    if (isNaN(parsedStart.getTime())) {
      return { valid: false, error: "INVALID_START_DATE" };
    }
    startDate = parsedStart;
  }

  if (endRaw) {
    const parsedEnd = new Date(endRaw);
    if (isNaN(parsedEnd.getTime())) {
      return { valid: false, error: "INVALID_END_DATE" };
    }
    endDate = parsedEnd;
  }

  if (startDate && endDate && startDate > endDate) {
    return { valid: false, error: "END_DATE_BEFORE_START_DATE" };
  }

  return { valid: true, startDate, endDate };
}

/**
 * Normalizes translations input into an array of translation items with language codes.
 * Supports both array format: [{ languageCode: "fa", title: "..." }]
 * and keyed object format: { fa: { title: "..." }, en: { title: "..." } }.
 *
 * @param {Array|Object} rawTranslations
 * @returns {Array<Object>}
 */
function normalizeTranslationsInput(rawTranslations) {
  if (!rawTranslations) return [];

  if (Array.isArray(rawTranslations)) {
    return rawTranslations.map((item) => ({
      ...item,
      languageCode: item.languageCode || item.code || item.language?.code,
    }));
  }

  if (typeof rawTranslations === "object") {
    return Object.entries(rawTranslations).map(([code, item]) => ({
      ...item,
      languageCode: code,
    }));
  }

  return [];
}

export const adminProjectsService = {
  /**
   * Retrieves a paginated list of projects with filtering.
   */
  async listProjects(options = {}) {
    try {
      const result = await adminProjectsRepository.listProjects(options);
      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.projects.service] Error listing projects:", e.message);
      return { ok: false, code: "INTERNAL_ERROR" };
    }
  },

  /**
   * Retrieves all categories for CMS filters and dropdowns.
   */
  async getCategories() {
    try {
      const categories = await adminProjectsRepository.findCategories();
      return { ok: true, data: categories };
    } catch (e) {
      console.error("[admin.projects.service] Error retrieving categories:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", data: [] };
    }
  },

  /**
   * Retrieves all technologies for CMS forms and filters.
   */
  async getTechnologies() {
    try {
      const technologies = await adminProjectsRepository.findTechnologies();
      return { ok: true, data: technologies };
    } catch (e) {
      console.error("[admin.projects.service] Error retrieving technologies:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", data: [] };
    }
  },

  /**
   * Retrieves full details for a project by ID for CMS editing.
   */
  async getProjectById(id) {
    if (!id || typeof id !== "string") {
      return { ok: false, code: "INVALID_ID" };
    }

    try {
      const project = await adminProjectsRepository.findProjectById(id);
      if (!project) {
        return { ok: false, code: "PROJECT_NOT_FOUND" };
      }
      return { ok: true, data: project };
    } catch (e) {
      console.error("[admin.projects.service] Error retrieving project:", e.message);
      return { ok: false, code: "INTERNAL_ERROR" };
    }
  },

  /**
   * Creates a new project with its translations, technology associations,
   * and creates an ActivityLog record in a single atomic transaction.
   *
   * @param {Object} payload
   * @param {Object} context
   * @param {string} context.adminId - Required authenticated admin ID
   * @param {string|null} [context.ipAddress=null]
   * @returns {Promise<{ok: boolean, data?: Object, code?: string, fieldErrors?: Object, message?: string}>}
   */
  async createProject(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId || typeof adminId !== "string") {
      return { ok: false, code: "UNAUTHORIZED", message: "Admin ID is required" };
    }

    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors: { general: "Payload is required" } };
    }

    const fieldErrors = {};

    // ── 1. Validate Slug ──────────────────────────────────────────────────────
    const rawSlug = payload.slug;
    if (!rawSlug || typeof rawSlug !== "string" || !isValidSlug(rawSlug.trim())) {
      fieldErrors.slug = "INVALID_SLUG_FORMAT";
    }

    const slug = rawSlug ? rawSlug.trim() : "";

    if (!fieldErrors.slug) {
      const existingSlug = await adminProjectsRepository.findProjectBySlug(slug);
      if (existingSlug) {
        return { ok: false, code: "SLUG_ALREADY_EXISTS", message: "Project slug already exists" };
      }
    }

    // ── 2. Validate Category ──────────────────────────────────────────────────
    if (payload.categoryId) {
      const category = await adminProjectsRepository.findCategoryById(payload.categoryId);
      if (!category) {
        fieldErrors.categoryId = "CATEGORY_NOT_FOUND";
      }
    }

    // ── 2b. Validate Featured Image Asset (if provided) ──────────────────────
    let featuredImageAssetId = null;
    if (payload.featuredImageAssetId) {
      const assetId = String(payload.featuredImageAssetId).trim();
      const mediaAsset = await adminProjectsRepository.findMediaAssetById(assetId);
      if (!mediaAsset || !String(mediaAsset.mimeType || "").startsWith("image/")) {
        fieldErrors.featuredImageAssetId = "MEDIA_ASSET_NOT_FOUND";
      } else {
        featuredImageAssetId = mediaAsset.id;
      }
    }

    // ── 3. Validate External URLs ─────────────────────────────────────────────
    let demoUrl = null;
    if (payload.demoUrl) {
      const urlCheck = validateExternalUrl(payload.demoUrl);
      if (!urlCheck.valid) {
        fieldErrors.demoUrl = urlCheck.error || "INVALID_URL";
      } else {
        demoUrl = urlCheck.url;
      }
    }

    let githubUrl = null;
    if (payload.githubUrl) {
      const urlCheck = validateExternalUrl(payload.githubUrl);
      if (!urlCheck.valid) {
        fieldErrors.githubUrl = urlCheck.error || "INVALID_URL";
      } else {
        githubUrl = urlCheck.url;
      }
    }

    let featuredImageUrl = null;
    if (payload.featuredImageUrl !== undefined) {
      const mediaUrlCheck = validateFeaturedImageUrl(payload.featuredImageUrl);
      if (!mediaUrlCheck.valid) {
        fieldErrors.featuredImageUrl = mediaUrlCheck.error || "INVALID_MEDIA_URL";
      } else {
        featuredImageUrl = mediaUrlCheck.url;
      }
    }

    // ── 4. Validate Dates ─────────────────────────────────────────────────────
    const dateCheck = validateDateRange(payload.startDate, payload.endDate);
    if (!dateCheck.valid) {
      if (dateCheck.error === "INVALID_START_DATE") fieldErrors.startDate = "INVALID_DATE";
      else if (dateCheck.error === "INVALID_END_DATE") fieldErrors.endDate = "INVALID_DATE";
      else if (dateCheck.error === "END_DATE_BEFORE_START_DATE") fieldErrors.endDate = "END_DATE_BEFORE_START_DATE";
    }

    // ── 5. Validate Display Order ─────────────────────────────────────────────
    let displayOrder = 0;
    if (payload.displayOrder !== undefined && payload.displayOrder !== null && payload.displayOrder !== "") {
      const parsedOrder = Number(payload.displayOrder);
      if (!Number.isInteger(parsedOrder)) {
        fieldErrors.displayOrder = "INVALID_INTEGER";
      } else {
        displayOrder = parsedOrder;
      }
    }

    // ── 6. Validate Technologies ──────────────────────────────────────────────
    let technologyIds = [];
    if (Array.isArray(payload.technologyIds) && payload.technologyIds.length > 0) {
      const uniqueIds = Array.from(new Set(payload.technologyIds.filter(Boolean)));
      const matchingTechs = await adminProjectsRepository.findTechnologiesByIds(uniqueIds);
      if (matchingTechs.length !== uniqueIds.length) {
        fieldErrors.technologyIds = "INVALID_TECHNOLOGY_IDS";
      } else {
        technologyIds = uniqueIds;
      }
    }

    // ── 7. Validate Translations ──────────────────────────────────────────────
    const enabledLanguages = await adminProjectsRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const rawTranslations = normalizeTranslationsInput(payload.translations);

    // Persian (fa) is strictly required on creation
    const faItem = rawTranslations.find((t) => t.languageCode === "fa");
    if (!faItem || !faItem.title || typeof faItem.title !== "string" || !faItem.title.trim()) {
      fieldErrors.fa_title = "PERSIAN_TITLE_REQUIRED";
    }
    if (!faItem || !faItem.shortDescription || typeof faItem.shortDescription !== "string" || !faItem.shortDescription.trim()) {
      fieldErrors.fa_shortDescription = "PERSIAN_SHORT_DESCRIPTION_REQUIRED";
    }

    const processedTranslations = [];

    for (const item of rawTranslations) {
      const code = item.languageCode;
      if (!code || !langMapByCode.has(code)) {
        fieldErrors.translations = `UNSUPPORTED_LANGUAGE_${code || "UNKNOWN"}`;
        continue;
      }

      const langRecord = langMapByCode.get(code);
      const title = item.title ? item.title.trim() : "";
      const shortDescription = item.shortDescription ? item.shortDescription.trim() : "";

      // For optional English translation: only validate if at least title or shortDescription is provided
      if (code !== "fa" && !title && !shortDescription) {
        continue;
      }

      if (title.length < 1 || title.length > 200) {
        fieldErrors[`${code}_title`] = "TITLE_LENGTH_OUT_OF_BOUNDS";
      }

      if (shortDescription.length < 1 || shortDescription.length > 1000) {
        fieldErrors[`${code}_shortDescription`] = "DESCRIPTION_LENGTH_OUT_OF_BOUNDS";
      }

      const status = item.status && VALID_STATUSES.includes(item.status) ? item.status : "DRAFT";

      processedTranslations.push({
        languageId: langRecord.id,
        title,
        shortDescription,
        fullContent: item.fullContent ? String(item.fullContent) : null,
        status,
      });
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    // ── 8. Execute Atomic Transaction ─────────────────────────────────────────
    try {
      const result = await adminProjectsRepository.runInTransaction(async (tx) => {
        const createdProject = await adminProjectsRepository.createProject(
          {
            slug,
            categoryId: payload.categoryId || null,
            featuredImageAssetId,
            featuredImageUrl,
            demoUrl,
            githubUrl,
            isFeatured: Boolean(payload.isFeatured),
            displayOrder,
            startDate: dateCheck.startDate,
            endDate: dateCheck.endDate,
            translations: processedTranslations,
            technologyIds,
          },
          tx
        );

        await adminProjectsRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_PROJECT",
            entityId: createdProject.id,
            details: {
              slug: createdProject.slug,
              translationsCount: processedTranslations.length,
            },
            ipAddress,
          },
          tx
        );

        return createdProject;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.projects.service] Transaction failure on createProject:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to create project in database transaction" };
    }
  },

  /**
   * Updates an existing project, updating translations independently and syncing technologies.
   * Runs mutation and ActivityLog recording in a single atomic transaction.
   *
   * @param {string} id
   * @param {Object} payload
   * @param {Object} context
   * @param {string} context.adminId - Required authenticated admin ID
   * @param {string|null} [context.ipAddress=null]
   * @returns {Promise<{ok: boolean, data?: Object, code?: string, fieldErrors?: Object, message?: string}>}
   */
  async updateProject(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId || typeof adminId !== "string") {
      return { ok: false, code: "UNAUTHORIZED", message: "Admin ID is required" };
    }

    if (!id || typeof id !== "string") {
      return { ok: false, code: "INVALID_ID" };
    }

    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors: { general: "Payload is required" } };
    }

    // Verify project exists
    const existing = await adminProjectsRepository.findProjectById(id);
    if (!existing) {
      return { ok: false, code: "PROJECT_NOT_FOUND" };
    }

    const fieldErrors = {};

    // ── 1. Validate Slug if provided ──────────────────────────────────────────
    let slug = existing.slug;
    if (payload.slug !== undefined) {
      const rawSlug = payload.slug ? String(payload.slug).trim() : "";
      if (!isValidSlug(rawSlug)) {
        fieldErrors.slug = "INVALID_SLUG_FORMAT";
      } else {
        slug = rawSlug;
        const duplicate = await adminProjectsRepository.findProjectBySlug(slug, id);
        if (duplicate) {
          return { ok: false, code: "SLUG_ALREADY_EXISTS", message: "Project slug already exists" };
        }
      }
    }

    // ── 2. Validate Category if provided ──────────────────────────────────────
    let categoryId = existing.categoryId;
    if (payload.categoryId !== undefined) {
      if (payload.categoryId) {
        const category = await adminProjectsRepository.findCategoryById(payload.categoryId);
        if (!category) {
          fieldErrors.categoryId = "CATEGORY_NOT_FOUND";
        } else {
          categoryId = payload.categoryId;
        }
      } else {
        categoryId = null;
      }
    }

    // ── 2b. Validate Featured Image Asset (if modified) ──────────────────────
    let featuredImageAssetId = existing.featuredImageAssetId;
    if (payload.featuredImageAssetId !== undefined) {
      if (payload.featuredImageAssetId === null || payload.featuredImageAssetId === "") {
        featuredImageAssetId = null;
      } else {
        const assetId = String(payload.featuredImageAssetId).trim();
        const mediaAsset = await adminProjectsRepository.findMediaAssetById(assetId);
        if (!mediaAsset || !String(mediaAsset.mimeType || "").startsWith("image/")) {
          fieldErrors.featuredImageAssetId = "MEDIA_ASSET_NOT_FOUND";
        } else {
          featuredImageAssetId = mediaAsset.id;
        }
      }
    }

    // ── 3. Validate External URLs ─────────────────────────────────────────────
    let demoUrl = existing.demoUrl;
    if (payload.demoUrl !== undefined) {
      const urlCheck = validateExternalUrl(payload.demoUrl);
      if (!urlCheck.valid) {
        fieldErrors.demoUrl = urlCheck.error || "INVALID_URL";
      } else {
        demoUrl = urlCheck.url;
      }
    }

    let githubUrl = existing.githubUrl;
    if (payload.githubUrl !== undefined) {
      const urlCheck = validateExternalUrl(payload.githubUrl);
      if (!urlCheck.valid) {
        fieldErrors.githubUrl = urlCheck.error || "INVALID_URL";
      } else {
        githubUrl = urlCheck.url;
      }
    }

    let featuredImageUrl = existing.featuredImageUrl;
    if (payload.featuredImageUrl !== undefined) {
      const mediaUrlCheck = validateFeaturedImageUrl(payload.featuredImageUrl);
      if (!mediaUrlCheck.valid) {
        fieldErrors.featuredImageUrl = mediaUrlCheck.error || "INVALID_MEDIA_URL";
      } else {
        featuredImageUrl = mediaUrlCheck.url;
      }
    }

    // ── 4. Validate Dates ─────────────────────────────────────────────────────
    let startDate = existing.startDate;
    let endDate = existing.endDate;

    const startInput = payload.startDate !== undefined ? payload.startDate : existing.startDate;
    const endInput = payload.endDate !== undefined ? payload.endDate : existing.endDate;

    const dateCheck = validateDateRange(startInput, endInput);
    if (!dateCheck.valid) {
      if (dateCheck.error === "INVALID_START_DATE") fieldErrors.startDate = "INVALID_DATE";
      else if (dateCheck.error === "INVALID_END_DATE") fieldErrors.endDate = "INVALID_DATE";
      else if (dateCheck.error === "END_DATE_BEFORE_START_DATE") fieldErrors.endDate = "END_DATE_BEFORE_START_DATE";
    } else {
      startDate = dateCheck.startDate;
      endDate = dateCheck.endDate;
    }

    // ── 5. Validate Display Order ─────────────────────────────────────────────
    let displayOrder = existing.displayOrder;
    if (payload.displayOrder !== undefined && payload.displayOrder !== null && payload.displayOrder !== "") {
      const parsedOrder = Number(payload.displayOrder);
      if (!Number.isInteger(parsedOrder)) {
        fieldErrors.displayOrder = "INVALID_INTEGER";
      } else {
        displayOrder = parsedOrder;
      }
    }

    // ── 6. Validate Technologies if provided ──────────────────────────────────
    let technologyIds = undefined;
    if (payload.technologyIds !== undefined) {
      if (Array.isArray(payload.technologyIds)) {
        const uniqueIds = Array.from(new Set(payload.technologyIds.filter(Boolean)));
        if (uniqueIds.length > 0) {
          const matchingTechs = await adminProjectsRepository.findTechnologiesByIds(uniqueIds);
          if (matchingTechs.length !== uniqueIds.length) {
            fieldErrors.technologyIds = "INVALID_TECHNOLOGY_IDS";
          } else {
            technologyIds = uniqueIds;
          }
        } else {
          technologyIds = [];
        }
      } else {
        fieldErrors.technologyIds = "INVALID_TECHNOLOGY_IDS";
      }
    }

    // ── 7. Validate Translations if provided ──────────────────────────────────
    const processedTranslations = [];
    if (payload.translations !== undefined) {
      const enabledLanguages = await adminProjectsRepository.findEnabledLanguages();
      const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));
      const rawTranslations = normalizeTranslationsInput(payload.translations);

      for (const item of rawTranslations) {
        const code = item.languageCode;
        if (!code || !langMapByCode.has(code)) {
          fieldErrors.translations = `UNSUPPORTED_LANGUAGE_${code || "UNKNOWN"}`;
          continue;
        }

        const langRecord = langMapByCode.get(code);
        const title = item.title !== undefined ? String(item.title).trim() : undefined;
        const shortDescription = item.shortDescription !== undefined ? String(item.shortDescription).trim() : undefined;

        if (title !== undefined && (title.length < 1 || title.length > 200)) {
          fieldErrors[`${code}_title`] = "TITLE_LENGTH_OUT_OF_BOUNDS";
        }

        if (shortDescription !== undefined && (shortDescription.length < 1 || shortDescription.length > 1000)) {
          fieldErrors[`${code}_shortDescription`] = "DESCRIPTION_LENGTH_OUT_OF_BOUNDS";
        }

        if (item.status && !VALID_STATUSES.includes(item.status)) {
          fieldErrors[`${code}_status`] = "INVALID_STATUS";
        }

        // Only include if at least one field is provided
        if (title || shortDescription || item.fullContent !== undefined || item.status) {
          // If creating a new translation row via update, ensure minimum title & description exist
          const existingTranslation = existing.translations.find((t) => t.languageId === langRecord.id);
          const finalTitle = title !== undefined ? title : existingTranslation?.title;
          const finalShortDesc = shortDescription !== undefined ? shortDescription : existingTranslation?.shortDescription;

          if (!finalTitle) {
            fieldErrors[`${code}_title`] = "TITLE_REQUIRED";
          }
          if (!finalShortDesc) {
            fieldErrors[`${code}_shortDescription`] = "DESCRIPTION_REQUIRED";
          }

          processedTranslations.push({
            languageId: langRecord.id,
            title: finalTitle,
            shortDescription: finalShortDesc,
            fullContent: item.fullContent !== undefined ? (item.fullContent ? String(item.fullContent) : null) : (existingTranslation?.fullContent || null),
            status: item.status || existingTranslation?.status || "DRAFT",
          });
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    // ── 8. Execute Atomic Transaction ─────────────────────────────────────────
    try {
      const result = await adminProjectsRepository.runInTransaction(async (tx) => {
        const updatedProject = await adminProjectsRepository.updateProject(
          id,
          {
            slug,
            categoryId,
            featuredImageAssetId,
            featuredImageUrl,
            demoUrl,
            githubUrl,
            isFeatured: payload.isFeatured !== undefined ? Boolean(payload.isFeatured) : existing.isFeatured,
            displayOrder,
            startDate,
            endDate,
            translations: processedTranslations,
            technologyIds,
          },
          tx
        );

        await adminProjectsRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_PROJECT",
            entityId: id,
            details: {
              slug,
              updatedFields: Object.keys(payload),
              translationsUpdated: processedTranslations.length,
            },
            ipAddress,
          },
          tx
        );

        return updatedProject;
      });

      return { ok: true, data: result, previousSlug: existing.slug };
    } catch (e) {
      console.error("[admin.projects.service] Transaction failure on updateProject:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update project in database transaction" };
    }
  },

  /**
   * Deletes a project and logs activity in a single atomic transaction.
   *
   * @param {string} id
   * @param {Object} context
   * @param {string} context.adminId - Required authenticated admin ID
   * @param {string|null} [context.ipAddress=null]
   * @returns {Promise<{ok: boolean, data?: Object, code?: string, message?: string}>}
   */
  async deleteProject(id, { adminId, ipAddress = null } = {}) {
    if (!adminId || typeof adminId !== "string") {
      return { ok: false, code: "UNAUTHORIZED", message: "Admin ID is required" };
    }

    if (!id || typeof id !== "string") {
      return { ok: false, code: "INVALID_ID" };
    }

    const existing = await adminProjectsRepository.findProjectById(id);
    if (!existing) {
      return { ok: false, code: "PROJECT_NOT_FOUND" };
    }

    try {
      const result = await adminProjectsRepository.runInTransaction(async (tx) => {
        const deleted = await adminProjectsRepository.deleteProject(id, tx);

        await adminProjectsRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_PROJECT",
            entityId: id,
            details: {
              slug: existing.slug,
            },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.projects.service] Transaction failure on deleteProject:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete project in database transaction" };
    }
  },
};
