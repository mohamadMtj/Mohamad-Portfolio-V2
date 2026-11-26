import { adminCategoriesRepository } from "./admin.categories.repository.js";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

export const adminCategoriesService = {
  // ── Project Categories ──────────────────────────────────────────────────────

  async getCategories() {
    try {
      const categories = await adminCategoriesRepository.findAllCategories();
      return { ok: true, data: categories };
    } catch (e) {
      console.error("[admin.categories.service] Error in getCategories:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch categories" };
    }
  },

  async getCategoryById(id) {
    if (!id || typeof id !== "string") {
      return { ok: false, code: "INVALID_ID" };
    }
    try {
      const category = await adminCategoriesRepository.findCategoryById(id.trim());
      if (!category) {
        return { ok: false, code: "CATEGORY_NOT_FOUND" };
      }
      return { ok: true, data: category };
    } catch (e) {
      console.error("[admin.categories.service] Error in getCategoryById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch category" };
    }
  },

  async createCategory(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    // 1. Validate slug
    const slug = typeof payload.slug === "string" ? payload.slug.trim().toLowerCase() : "";
    if (!slug) {
      fieldErrors.slug = "SLUG_REQUIRED";
    } else if (slug.length < 2 || slug.length > 50 || !SLUG_REGEX.test(slug)) {
      fieldErrors.slug = "SLUG_INVALID_FORMAT";
    }

    // 2. Slug uniqueness
    if (!fieldErrors.slug) {
      const existingSlug = await adminCategoriesRepository.findCategoryBySlug(slug);
      if (existingSlug) {
        fieldErrors.slug = "SLUG_ALREADY_EXISTS";
      }
    }

    // 3. Display Order
    let displayOrder = 0;
    if (payload.displayOrder !== undefined && payload.displayOrder !== null) {
      const num = parseInt(payload.displayOrder, 10);
      if (isNaN(num) || num < 0 || num > 9999) {
        fieldErrors.displayOrder = "DISPLAY_ORDER_INVALID";
      } else {
        displayOrder = num;
      }
    }

    // 4. Validate Translations
    const enabledLanguages = await adminCategoriesRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const processedTranslations = [];
    if (Array.isArray(payload.translations)) {
      for (const item of payload.translations) {
        const code = item.languageCode || item.code;
        if (!code || !langMapByCode.has(code)) continue;

        const langRecord = langMapByCode.get(code);
        const name = item.name ? String(item.name).trim() : "";
        const description = item.description ? String(item.description).trim() : null;
        const status = item.status && VALID_STATUSES.includes(item.status) ? item.status : "DRAFT";

        if (code === "fa" && (!name || name.length > 100)) {
          fieldErrors.fa_name = "PERSIAN_NAME_REQUIRED";
        } else if (name && (name.length < 1 || name.length > 100)) {
          fieldErrors[`${code}_name`] = "NAME_OUT_OF_BOUNDS";
        }

        if (name) {
          processedTranslations.push({
            languageId: langRecord.id,
            name,
            description,
            status,
          });
        }
      }
    }

    if (!processedTranslations.some((t) => t.languageId === langMapByCode.get("fa")?.id)) {
      fieldErrors.fa_name = "PERSIAN_NAME_REQUIRED";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminCategoriesRepository.runInTransaction(async (tx) => {
        const created = await adminCategoriesRepository.createCategory(
          {
            slug,
            displayOrder,
            translations: processedTranslations,
          },
          tx
        );

        await adminCategoriesRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_CATEGORY",
            entityId: created.id,
            details: { slug },
            ipAddress,
          },
          tx
        );

        return created;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.categories.service] Error in createCategory:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to create category" };
    }
  },

  async updateCategory(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminCategoriesRepository.findCategoryById(id.trim());
    if (!existing) return { ok: false, code: "CATEGORY_NOT_FOUND" };

    const fieldErrors = {};

    let slug = existing.slug;
    if (payload.slug !== undefined) {
      const clean = String(payload.slug).trim().toLowerCase();
      if (!clean) {
        fieldErrors.slug = "SLUG_REQUIRED";
      } else if (clean.length < 2 || clean.length > 50 || !SLUG_REGEX.test(clean)) {
        fieldErrors.slug = "SLUG_INVALID_FORMAT";
      } else if (clean !== existing.slug) {
        const duplicate = await adminCategoriesRepository.findCategoryBySlug(clean);
        if (duplicate && duplicate.id !== existing.id) {
          fieldErrors.slug = "SLUG_ALREADY_EXISTS";
        } else {
          slug = clean;
        }
      }
    }

    let displayOrder = existing.displayOrder;
    if (payload.displayOrder !== undefined && payload.displayOrder !== null) {
      const num = parseInt(payload.displayOrder, 10);
      if (isNaN(num) || num < 0 || num > 9999) {
        fieldErrors.displayOrder = "DISPLAY_ORDER_INVALID";
      } else {
        displayOrder = num;
      }
    }

    const enabledLanguages = await adminCategoriesRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const processedTranslations = [];
    if (Array.isArray(payload.translations)) {
      for (const item of payload.translations) {
        const code = item.languageCode || item.code;
        if (!code || !langMapByCode.has(code)) continue;

        const langRecord = langMapByCode.get(code);
        const name = item.name !== undefined ? String(item.name).trim() : undefined;
        const description = item.description !== undefined ? (item.description ? String(item.description).trim() : null) : undefined;
        const status = item.status && VALID_STATUSES.includes(item.status) ? item.status : undefined;

        if (name !== undefined && (name.length < 1 || name.length > 100)) {
          fieldErrors[`${code}_name`] = "NAME_OUT_OF_BOUNDS";
        }

        const existingTrans = existing.translations.find((t) => t.languageId === langRecord.id);
        const finalName = name !== undefined ? name : existingTrans?.name;

        if (code === "fa" && !finalName) {
          fieldErrors.fa_name = "PERSIAN_NAME_REQUIRED";
        }

        if (finalName) {
          processedTranslations.push({
            languageId: langRecord.id,
            name: finalName,
            description: description !== undefined ? description : (existingTrans?.description || null),
            status: status || existingTrans?.status || "DRAFT",
          });
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminCategoriesRepository.runInTransaction(async (tx) => {
        const updated = await adminCategoriesRepository.updateCategory(
          existing.id,
          {
            slug,
            displayOrder,
            translations: processedTranslations,
          },
          tx
        );

        await adminCategoriesRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_CATEGORY",
            entityId: existing.id,
            details: { slug, updatedFields: Object.keys(payload) },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.categories.service] Error in updateCategory:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update category" };
    }
  },

  async deleteCategory(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminCategoriesRepository.findCategoryById(id.trim());
    if (!existing) return { ok: false, code: "CATEGORY_NOT_FOUND" };

    // Safety rule: check if in use by projects
    const projectsCount = await adminCategoriesRepository.countProjectsUsingCategory(existing.id);
    if (projectsCount > 0) {
      return {
        ok: false,
        code: "CATEGORY_IN_USE",
        message: `این دسته‌بندی در ${projectsCount} پروژه استفاده شده است و حذف آن مجاز نیست.`,
        details: { projectsCount },
      };
    }

    try {
      const result = await adminCategoriesRepository.runInTransaction(async (tx) => {
        const deleted = await adminCategoriesRepository.deleteCategory(existing.id, tx);

        await adminCategoriesRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_CATEGORY",
            entityId: existing.id,
            details: { slug: existing.slug },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.categories.service] Error in deleteCategory:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete category" };
    }
  },

  // ── Technologies ────────────────────────────────────────────────────────────

  async getTechnologies() {
    try {
      const technologies = await adminCategoriesRepository.findAllTechnologies();
      return { ok: true, data: technologies };
    } catch (e) {
      console.error("[admin.categories.service] Error in getTechnologies:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch technologies" };
    }
  },

  async getTechnologyById(id) {
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
    try {
      const tech = await adminCategoriesRepository.findTechnologyById(id.trim());
      if (!tech) return { ok: false, code: "TECHNOLOGY_NOT_FOUND" };
      return { ok: true, data: tech };
    } catch (e) {
      console.error("[admin.categories.service] Error in getTechnologyById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch technology" };
    }
  },

  async createTechnology(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    if (!name || name.length < 1 || name.length > 100) {
      fieldErrors.name = "NAME_REQUIRED";
    }

    const slug = typeof payload.slug === "string" ? payload.slug.trim().toLowerCase() : "";
    if (!slug || slug.length < 1 || slug.length > 50 || !SLUG_REGEX.test(slug)) {
      fieldErrors.slug = "SLUG_INVALID_FORMAT";
    }

    if (!fieldErrors.name) {
      const existingName = await adminCategoriesRepository.findTechnologyByName(name);
      if (existingName) fieldErrors.name = "NAME_ALREADY_EXISTS";
    }

    if (!fieldErrors.slug) {
      const existingSlug = await adminCategoriesRepository.findTechnologyBySlug(slug);
      if (existingSlug) fieldErrors.slug = "SLUG_ALREADY_EXISTS";
    }

    const icon = payload.icon ? String(payload.icon).trim() : null;
    const category = payload.category ? String(payload.category).trim() : null;

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminCategoriesRepository.runInTransaction(async (tx) => {
        const created = await adminCategoriesRepository.createTechnology(
          { name, slug, icon, category },
          tx
        );

        await adminCategoriesRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_TECHNOLOGY",
            entityId: created.id,
            details: { name, slug },
            ipAddress,
          },
          tx
        );

        return created;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.categories.service] Error in createTechnology:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to create technology" };
    }
  },

  async updateTechnology(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminCategoriesRepository.findTechnologyById(id.trim());
    if (!existing) return { ok: false, code: "TECHNOLOGY_NOT_FOUND" };

    const fieldErrors = {};

    let name = existing.name;
    if (payload.name !== undefined) {
      const clean = String(payload.name).trim();
      if (!clean || clean.length < 1 || clean.length > 100) {
        fieldErrors.name = "NAME_REQUIRED";
      } else if (clean !== existing.name) {
        const duplicate = await adminCategoriesRepository.findTechnologyByName(clean);
        if (duplicate && duplicate.id !== existing.id) {
          fieldErrors.name = "NAME_ALREADY_EXISTS";
        } else {
          name = clean;
        }
      }
    }

    let slug = existing.slug;
    if (payload.slug !== undefined) {
      const clean = String(payload.slug).trim().toLowerCase();
      if (!clean || clean.length < 1 || clean.length > 50 || !SLUG_REGEX.test(clean)) {
        fieldErrors.slug = "SLUG_INVALID_FORMAT";
      } else if (clean !== existing.slug) {
        const duplicate = await adminCategoriesRepository.findTechnologyBySlug(clean);
        if (duplicate && duplicate.id !== existing.id) {
          fieldErrors.slug = "SLUG_ALREADY_EXISTS";
        } else {
          slug = clean;
        }
      }
    }

    const icon = payload.icon !== undefined ? (payload.icon ? String(payload.icon).trim() : null) : existing.icon;
    const category = payload.category !== undefined ? (payload.category ? String(payload.category).trim() : null) : existing.category;

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminCategoriesRepository.runInTransaction(async (tx) => {
        const updated = await adminCategoriesRepository.updateTechnology(
          existing.id,
          { name, slug, icon, category },
          tx
        );

        await adminCategoriesRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_TECHNOLOGY",
            entityId: existing.id,
            details: { name, slug, updatedFields: Object.keys(payload) },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.categories.service] Error in updateTechnology:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update technology" };
    }
  },

  async deleteTechnology(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminCategoriesRepository.findTechnologyById(id.trim());
    if (!existing) return { ok: false, code: "TECHNOLOGY_NOT_FOUND" };

    const projectsCount = await adminCategoriesRepository.countProjectsUsingTechnology(existing.id);
    const skillsCount = await adminCategoriesRepository.countSkillsUsingTechnology(existing.id);

    if (projectsCount > 0 || skillsCount > 0) {
      return {
        ok: false,
        code: "TECHNOLOGY_IN_USE",
        message: `این فناوری در ${projectsCount} پروژه و ${skillsCount} مهارت استفاده شده است و حذف آن مجاز نیست.`,
        details: { projectsCount, skillsCount },
      };
    }

    try {
      const result = await adminCategoriesRepository.runInTransaction(async (tx) => {
        const deleted = await adminCategoriesRepository.deleteTechnology(existing.id, tx);

        await adminCategoriesRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_TECHNOLOGY",
            entityId: existing.id,
            details: { name: existing.name, slug: existing.slug },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.categories.service] Error in deleteTechnology:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete technology" };
    }
  },
};
