import { adminSkillsRepository } from "./admin.skills.repository.js";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

export const adminSkillsService = {
  // ── Skill Categories ───────────────────────────────────────────────────────

  async getSkillCategories() {
    try {
      const categories = await adminSkillsRepository.findAllSkillCategories();
      return { ok: true, data: categories };
    } catch (e) {
      console.error("[admin.skills.service] Error in getSkillCategories:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch skill categories" };
    }
  },

  async getSkillCategoryById(id) {
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
    try {
      const cat = await adminSkillsRepository.findSkillCategoryById(id.trim());
      if (!cat) return { ok: false, code: "SKILL_CATEGORY_NOT_FOUND" };
      return { ok: true, data: cat };
    } catch (e) {
      console.error("[admin.skills.service] Error in getSkillCategoryById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch skill category" };
    }
  },

  async createSkillCategory(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    const slug = typeof payload.slug === "string" ? payload.slug.trim().toLowerCase() : "";
    if (!slug) {
      fieldErrors.slug = "SLUG_REQUIRED";
    } else if (slug.length < 2 || slug.length > 50 || !SLUG_REGEX.test(slug)) {
      fieldErrors.slug = "SLUG_INVALID_FORMAT";
    } else {
      const existing = await adminSkillsRepository.findSkillCategoryBySlug(slug);
      if (existing) fieldErrors.slug = "SLUG_ALREADY_EXISTS";
    }

    let displayOrder = 0;
    if (payload.displayOrder !== undefined && payload.displayOrder !== null) {
      const num = parseInt(payload.displayOrder, 10);
      if (isNaN(num) || num < 0 || num > 9999) {
        fieldErrors.displayOrder = "DISPLAY_ORDER_INVALID";
      } else {
        displayOrder = num;
      }
    }

    const enabledLanguages = await adminSkillsRepository.findEnabledLanguages();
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
      const result = await adminSkillsRepository.runInTransaction(async (tx) => {
        const created = await adminSkillsRepository.createSkillCategory(
          { slug, displayOrder, translations: processedTranslations },
          tx
        );

        await adminSkillsRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_SKILL_CATEGORY",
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
      console.error("[admin.skills.service] Error in createSkillCategory:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to create skill category" };
    }
  },

  async updateSkillCategory(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminSkillsRepository.findSkillCategoryById(id.trim());
    if (!existing) return { ok: false, code: "SKILL_CATEGORY_NOT_FOUND" };

    const fieldErrors = {};

    let slug = existing.slug;
    if (payload.slug !== undefined) {
      const clean = String(payload.slug).trim().toLowerCase();
      if (!clean) {
        fieldErrors.slug = "SLUG_REQUIRED";
      } else if (clean.length < 2 || clean.length > 50 || !SLUG_REGEX.test(clean)) {
        fieldErrors.slug = "SLUG_INVALID_FORMAT";
      } else if (clean !== existing.slug) {
        const duplicate = await adminSkillsRepository.findSkillCategoryBySlug(clean);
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

    const enabledLanguages = await adminSkillsRepository.findEnabledLanguages();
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
      const result = await adminSkillsRepository.runInTransaction(async (tx) => {
        const updated = await adminSkillsRepository.updateSkillCategory(
          existing.id,
          { slug, displayOrder, translations: processedTranslations },
          tx
        );

        await adminSkillsRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_SKILL_CATEGORY",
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
      console.error("[admin.skills.service] Error in updateSkillCategory:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update skill category" };
    }
  },

  async deleteSkillCategory(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminSkillsRepository.findSkillCategoryById(id.trim());
    if (!existing) return { ok: false, code: "SKILL_CATEGORY_NOT_FOUND" };

    const skillsCount = await adminSkillsRepository.countSkillsInCategory(existing.id);
    if (skillsCount > 0) {
      return {
        ok: false,
        code: "CATEGORY_HAS_SKILLS",
        message: `این دسته‌بندی دارای ${skillsCount} مهارت است و حذف آن مجاز نیست. ابتدا مهارت‌ها را حذف یا جابجا کنید.`,
        details: { skillsCount },
      };
    }

    try {
      const result = await adminSkillsRepository.runInTransaction(async (tx) => {
        const deleted = await adminSkillsRepository.deleteSkillCategory(existing.id, tx);

        await adminSkillsRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_SKILL_CATEGORY",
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
      console.error("[admin.skills.service] Error in deleteSkillCategory:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete skill category" };
    }
  },

  // ── Skills ─────────────────────────────────────────────────────────────────

  async getSkills(filter = {}) {
    try {
      const skills = await adminSkillsRepository.findAllSkills(filter);
      return { ok: true, data: skills };
    } catch (e) {
      console.error("[admin.skills.service] Error in getSkills:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch skills" };
    }
  },

  async getSkillById(id) {
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
    try {
      const skill = await adminSkillsRepository.findSkillById(id.trim());
      if (!skill) return { ok: false, code: "SKILL_NOT_FOUND" };
      return { ok: true, data: skill };
    } catch (e) {
      console.error("[admin.skills.service] Error in getSkillById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch skill" };
    }
  },

  async createSkill(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    if (!name || name.length < 1 || name.length > 100) {
      fieldErrors.name = "NAME_REQUIRED";
    }

    const categoryId = typeof payload.categoryId === "string" ? payload.categoryId.trim() : "";
    if (!categoryId) {
      fieldErrors.categoryId = "CATEGORY_REQUIRED";
    } else {
      const cat = await adminSkillsRepository.findSkillCategoryById(categoryId);
      if (!cat) fieldErrors.categoryId = "CATEGORY_NOT_FOUND";
    }

    if (!fieldErrors.name && !fieldErrors.categoryId) {
      const duplicate = await adminSkillsRepository.findSkillByNameAndCategory(categoryId, name);
      if (duplicate) fieldErrors.name = "SKILL_NAME_EXISTS_IN_CATEGORY";
    }

    let proficiency = null;
    if (payload.proficiency !== undefined && payload.proficiency !== null) {
      const num = parseInt(payload.proficiency, 10);
      if (isNaN(num) || num < 0 || num > 100) {
        fieldErrors.proficiency = "PROFICIENCY_OUT_OF_BOUNDS";
      } else {
        proficiency = num;
      }
    }

    let displayOrder = 0;
    if (payload.displayOrder !== undefined && payload.displayOrder !== null) {
      const num = parseInt(payload.displayOrder, 10);
      if (isNaN(num) || num < 0 || num > 9999) {
        fieldErrors.displayOrder = "DISPLAY_ORDER_INVALID";
      } else {
        displayOrder = num;
      }
    }

    const technologyId = payload.technologyId ? String(payload.technologyId).trim() : null;
    const icon = payload.icon ? String(payload.icon).trim() : null;
    const isFeatured = Boolean(payload.isFeatured);

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminSkillsRepository.runInTransaction(async (tx) => {
        const created = await adminSkillsRepository.createSkill(
          { name, categoryId, technologyId, proficiency, icon, isFeatured, displayOrder },
          tx
        );

        await adminSkillsRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_SKILL",
            entityId: created.id,
            details: { name, categoryId },
            ipAddress,
          },
          tx
        );

        return created;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.skills.service] Error in createSkill:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to create skill" };
    }
  },

  async updateSkill(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminSkillsRepository.findSkillById(id.trim());
    if (!existing) return { ok: false, code: "SKILL_NOT_FOUND" };

    const fieldErrors = {};

    let name = existing.name;
    let categoryId = existing.categoryId;

    if (payload.categoryId !== undefined) {
      const cleanCat = String(payload.categoryId).trim();
      if (!cleanCat) {
        fieldErrors.categoryId = "CATEGORY_REQUIRED";
      } else {
        const cat = await adminSkillsRepository.findSkillCategoryById(cleanCat);
        if (!cat) fieldErrors.categoryId = "CATEGORY_NOT_FOUND";
        else categoryId = cleanCat;
      }
    }

    if (payload.name !== undefined) {
      const cleanName = String(payload.name).trim();
      if (!cleanName || cleanName.length < 1 || cleanName.length > 100) {
        fieldErrors.name = "NAME_REQUIRED";
      } else {
        name = cleanName;
      }
    }

    if (!fieldErrors.name && !fieldErrors.categoryId && (name !== existing.name || categoryId !== existing.categoryId)) {
      const duplicate = await adminSkillsRepository.findSkillByNameAndCategory(categoryId, name);
      if (duplicate && duplicate.id !== existing.id) {
        fieldErrors.name = "SKILL_NAME_EXISTS_IN_CATEGORY";
      }
    }

    let proficiency = existing.proficiency;
    if (payload.proficiency !== undefined) {
      if (payload.proficiency === null || payload.proficiency === "") {
        proficiency = null;
      } else {
        const num = parseInt(payload.proficiency, 10);
        if (isNaN(num) || num < 0 || num > 100) {
          fieldErrors.proficiency = "PROFICIENCY_OUT_OF_BOUNDS";
        } else {
          proficiency = num;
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

    const technologyId = payload.technologyId !== undefined
      ? (payload.technologyId ? String(payload.technologyId).trim() : null)
      : existing.technologyId;

    const icon = payload.icon !== undefined
      ? (payload.icon ? String(payload.icon).trim() : null)
      : existing.icon;

    const isFeatured = payload.isFeatured !== undefined
      ? Boolean(payload.isFeatured)
      : existing.isFeatured;

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminSkillsRepository.runInTransaction(async (tx) => {
        const updated = await adminSkillsRepository.updateSkill(
          existing.id,
          { name, categoryId, technologyId, proficiency, icon, isFeatured, displayOrder },
          tx
        );

        await adminSkillsRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_SKILL",
            entityId: existing.id,
            details: { name, updatedFields: Object.keys(payload) },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.skills.service] Error in updateSkill:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update skill" };
    }
  },

  async deleteSkill(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminSkillsRepository.findSkillById(id.trim());
    if (!existing) return { ok: false, code: "SKILL_NOT_FOUND" };

    try {
      const result = await adminSkillsRepository.runInTransaction(async (tx) => {
        const deleted = await adminSkillsRepository.deleteSkill(existing.id, tx);

        await adminSkillsRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_SKILL",
            entityId: existing.id,
            details: { name: existing.name },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.skills.service] Error in deleteSkill:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete skill" };
    }
  },
};
