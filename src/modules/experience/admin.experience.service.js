import { adminExperienceRepository } from "./admin.experience.repository.js";

const VALID_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

export const adminExperienceService = {
  // ── Experiences ────────────────────────────────────────────────────────────

  async getExperiences() {
    try {
      const records = await adminExperienceRepository.findAllExperiences();
      return { ok: true, data: records };
    } catch (e) {
      console.error("[admin.experience.service] Error in getExperiences:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch experiences" };
    }
  },

  async getExperienceById(id) {
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
    try {
      const record = await adminExperienceRepository.findExperienceById(id.trim());
      if (!record) return { ok: false, code: "EXPERIENCE_NOT_FOUND" };
      return { ok: true, data: record };
    } catch (e) {
      console.error("[admin.experience.service] Error in getExperienceById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch experience" };
    }
  },

  async createExperience(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    const company = typeof payload.company === "string" ? payload.company.trim() : "";
    if (!company || company.length > 100) {
      fieldErrors.company = "COMPANY_REQUIRED";
    }

    let startDate = null;
    if (!payload.startDate) {
      fieldErrors.startDate = "START_DATE_REQUIRED";
    } else {
      startDate = new Date(payload.startDate);
      if (isNaN(startDate.getTime())) {
        fieldErrors.startDate = "START_DATE_INVALID";
      }
    }

    const isCurrent = Boolean(payload.isCurrent);
    let endDate = null;
    if (!isCurrent && payload.endDate) {
      endDate = new Date(payload.endDate);
      if (isNaN(endDate.getTime())) {
        fieldErrors.endDate = "END_DATE_INVALID";
      } else if (endDate < startDate) {
        fieldErrors.endDate = "END_DATE_BEFORE_START_DATE";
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

    const enabledLanguages = await adminExperienceRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const processedTranslations = [];
    if (Array.isArray(payload.translations)) {
      for (const item of payload.translations) {
        const code = item.languageCode || item.code;
        if (!code || !langMapByCode.has(code)) continue;

        const langRecord = langMapByCode.get(code);
        const position = item.position ? String(item.position).trim() : "";
        const location = item.location ? String(item.location).trim() : null;
        const description = item.description ? String(item.description).trim() : null;
        const status = item.status && VALID_STATUSES.includes(item.status) ? item.status : "DRAFT";

        if (code === "fa" && (!position || position.length > 100)) {
          fieldErrors.fa_position = "PERSIAN_POSITION_REQUIRED";
        } else if (position && (position.length < 1 || position.length > 100)) {
          fieldErrors[`${code}_position`] = "POSITION_OUT_OF_BOUNDS";
        }

        if (position) {
          processedTranslations.push({
            languageId: langRecord.id,
            position,
            location,
            description,
            status,
          });
        }
      }
    }

    if (!processedTranslations.some((t) => t.languageId === langMapByCode.get("fa")?.id)) {
      fieldErrors.fa_position = "PERSIAN_POSITION_REQUIRED";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminExperienceRepository.runInTransaction(async (tx) => {
        const created = await adminExperienceRepository.createExperience(
          {
            company,
            companyUrl: payload.companyUrl ? String(payload.companyUrl).trim() : null,
            logoAssetId: payload.logoAssetId || null,
            logoUrl: payload.logoUrl ? String(payload.logoUrl).trim() : null,
            employmentType: payload.employmentType ? String(payload.employmentType).trim() : null,
            startDate,
            endDate,
            isCurrent,
            displayOrder,
            translations: processedTranslations,
          },
          tx
        );

        await adminExperienceRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_EXPERIENCE",
            entityId: created.id,
            details: { company },
            ipAddress,
          },
          tx
        );

        return created;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.experience.service] Error in createExperience:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to create experience" };
    }
  },

  async updateExperience(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminExperienceRepository.findExperienceById(id.trim());
    if (!existing) return { ok: false, code: "EXPERIENCE_NOT_FOUND" };

    const fieldErrors = {};

    let company = existing.company;
    if (payload.company !== undefined) {
      const clean = String(payload.company).trim();
      if (!clean || clean.length > 100) fieldErrors.company = "COMPANY_REQUIRED";
      else company = clean;
    }

    let startDate = existing.startDate;
    if (payload.startDate !== undefined) {
      const d = new Date(payload.startDate);
      if (isNaN(d.getTime())) fieldErrors.startDate = "START_DATE_INVALID";
      else startDate = d;
    }

    let isCurrent = existing.isCurrent;
    if (payload.isCurrent !== undefined) {
      isCurrent = Boolean(payload.isCurrent);
    }

    let endDate = existing.endDate;
    if (isCurrent) {
      endDate = null;
    } else if (payload.endDate !== undefined) {
      if (payload.endDate === null || payload.endDate === "") {
        endDate = null;
      } else {
        const d = new Date(payload.endDate);
        if (isNaN(d.getTime())) {
          fieldErrors.endDate = "END_DATE_INVALID";
        } else if (d < startDate) {
          fieldErrors.endDate = "END_DATE_BEFORE_START_DATE";
        } else {
          endDate = d;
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

    const enabledLanguages = await adminExperienceRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const processedTranslations = [];
    if (Array.isArray(payload.translations)) {
      for (const item of payload.translations) {
        const code = item.languageCode || item.code;
        if (!code || !langMapByCode.has(code)) continue;

        const langRecord = langMapByCode.get(code);
        const position = item.position !== undefined ? String(item.position).trim() : undefined;
        const location = item.location !== undefined ? (item.location ? String(item.location).trim() : null) : undefined;
        const description = item.description !== undefined ? (item.description ? String(item.description).trim() : null) : undefined;
        const status = item.status && VALID_STATUSES.includes(item.status) ? item.status : undefined;

        const existingTrans = existing.translations.find((t) => t.languageId === langRecord.id);
        const finalPosition = position !== undefined ? position : existingTrans?.position;

        if (code === "fa" && !finalPosition) {
          fieldErrors.fa_position = "PERSIAN_POSITION_REQUIRED";
        }

        if (finalPosition) {
          processedTranslations.push({
            languageId: langRecord.id,
            position: finalPosition,
            location: location !== undefined ? location : (existingTrans?.location || null),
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
      const result = await adminExperienceRepository.runInTransaction(async (tx) => {
        const updated = await adminExperienceRepository.updateExperience(
          existing.id,
          {
            company,
            companyUrl: payload.companyUrl !== undefined ? (payload.companyUrl ? String(payload.companyUrl).trim() : null) : existing.companyUrl,
            logoAssetId: payload.logoAssetId !== undefined ? (payload.logoAssetId || null) : existing.logoAssetId,
            logoUrl: payload.logoUrl !== undefined ? (payload.logoUrl ? String(payload.logoUrl).trim() : null) : existing.logoUrl,
            employmentType: payload.employmentType !== undefined ? (payload.employmentType ? String(payload.employmentType).trim() : null) : existing.employmentType,
            startDate,
            endDate,
            isCurrent,
            displayOrder,
            translations: processedTranslations,
          },
          tx
        );

        await adminExperienceRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_EXPERIENCE",
            entityId: existing.id,
            details: { company, updatedFields: Object.keys(payload) },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.experience.service] Error in updateExperience:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update experience" };
    }
  },

  async deleteExperience(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminExperienceRepository.findExperienceById(id.trim());
    if (!existing) return { ok: false, code: "EXPERIENCE_NOT_FOUND" };

    try {
      const result = await adminExperienceRepository.runInTransaction(async (tx) => {
        const deleted = await adminExperienceRepository.deleteExperience(existing.id, tx);

        await adminExperienceRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_EXPERIENCE",
            entityId: existing.id,
            details: { company: existing.company },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.experience.service] Error in deleteExperience:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete experience" };
    }
  },

  // ── Educations ─────────────────────────────────────────────────────────────

  async getEducations() {
    try {
      const records = await adminExperienceRepository.findAllEducations();
      return { ok: true, data: records };
    } catch (e) {
      console.error("[admin.experience.service] Error in getEducations:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch educations" };
    }
  },

  async getEducationById(id) {
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
    try {
      const record = await adminExperienceRepository.findEducationById(id.trim());
      if (!record) return { ok: false, code: "EDUCATION_NOT_FOUND" };
      return { ok: true, data: record };
    } catch (e) {
      console.error("[admin.experience.service] Error in getEducationById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch education" };
    }
  },

  async createEducation(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    const institution = typeof payload.institution === "string" ? payload.institution.trim() : "";
    if (!institution || institution.length > 100) {
      fieldErrors.institution = "INSTITUTION_REQUIRED";
    }

    let startDate = null;
    if (!payload.startDate) {
      fieldErrors.startDate = "START_DATE_REQUIRED";
    } else {
      startDate = new Date(payload.startDate);
      if (isNaN(startDate.getTime())) {
        fieldErrors.startDate = "START_DATE_INVALID";
      }
    }

    const isCurrent = Boolean(payload.isCurrent);
    let endDate = null;
    if (!isCurrent && payload.endDate) {
      endDate = new Date(payload.endDate);
      if (isNaN(endDate.getTime())) {
        fieldErrors.endDate = "END_DATE_INVALID";
      } else if (endDate < startDate) {
        fieldErrors.endDate = "END_DATE_BEFORE_START_DATE";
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

    const enabledLanguages = await adminExperienceRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const processedTranslations = [];
    if (Array.isArray(payload.translations)) {
      for (const item of payload.translations) {
        const code = item.languageCode || item.code;
        if (!code || !langMapByCode.has(code)) continue;

        const langRecord = langMapByCode.get(code);
        const degree = item.degree ? String(item.degree).trim() : "";
        const fieldOfStudy = item.fieldOfStudy ? String(item.fieldOfStudy).trim() : "";
        const grade = item.grade ? String(item.grade).trim() : null;
        const description = item.description ? String(item.description).trim() : null;
        const status = item.status && VALID_STATUSES.includes(item.status) ? item.status : "DRAFT";

        if (code === "fa" && (!degree || !fieldOfStudy)) {
          if (!degree) fieldErrors.fa_degree = "PERSIAN_DEGREE_REQUIRED";
          if (!fieldOfStudy) fieldErrors.fa_fieldOfStudy = "PERSIAN_FIELD_OF_STUDY_REQUIRED";
        }

        if (degree && fieldOfStudy) {
          processedTranslations.push({
            languageId: langRecord.id,
            degree,
            fieldOfStudy,
            grade,
            description,
            status,
          });
        }
      }
    }

    if (!processedTranslations.some((t) => t.languageId === langMapByCode.get("fa")?.id)) {
      if (!fieldErrors.fa_degree) fieldErrors.fa_degree = "PERSIAN_DEGREE_REQUIRED";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminExperienceRepository.runInTransaction(async (tx) => {
        const created = await adminExperienceRepository.createEducation(
          {
            institution,
            logoAssetId: payload.logoAssetId || null,
            logoUrl: payload.logoUrl ? String(payload.logoUrl).trim() : null,
            startDate,
            endDate,
            isCurrent,
            displayOrder,
            translations: processedTranslations,
          },
          tx
        );

        await adminExperienceRepository.createActivityLog(
          {
            adminId,
            action: "CREATE_EDUCATION",
            entityId: created.id,
            details: { institution },
            ipAddress,
          },
          tx
        );

        return created;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.experience.service] Error in createEducation:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to create education" };
    }
  },

  async updateEducation(id, payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminExperienceRepository.findEducationById(id.trim());
    if (!existing) return { ok: false, code: "EDUCATION_NOT_FOUND" };

    const fieldErrors = {};

    let institution = existing.institution;
    if (payload.institution !== undefined) {
      const clean = String(payload.institution).trim();
      if (!clean || clean.length > 100) fieldErrors.institution = "INSTITUTION_REQUIRED";
      else institution = clean;
    }

    let startDate = existing.startDate;
    if (payload.startDate !== undefined) {
      const d = new Date(payload.startDate);
      if (isNaN(d.getTime())) fieldErrors.startDate = "START_DATE_INVALID";
      else startDate = d;
    }

    let isCurrent = existing.isCurrent;
    if (payload.isCurrent !== undefined) {
      isCurrent = Boolean(payload.isCurrent);
    }

    let endDate = existing.endDate;
    if (isCurrent) {
      endDate = null;
    } else if (payload.endDate !== undefined) {
      if (payload.endDate === null || payload.endDate === "") {
        endDate = null;
      } else {
        const d = new Date(payload.endDate);
        if (isNaN(d.getTime())) {
          fieldErrors.endDate = "END_DATE_INVALID";
        } else if (d < startDate) {
          fieldErrors.endDate = "END_DATE_BEFORE_START_DATE";
        } else {
          endDate = d;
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

    const enabledLanguages = await adminExperienceRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const processedTranslations = [];
    if (Array.isArray(payload.translations)) {
      for (const item of payload.translations) {
        const code = item.languageCode || item.code;
        if (!code || !langMapByCode.has(code)) continue;

        const langRecord = langMapByCode.get(code);
        const existingTrans = existing.translations.find((t) => t.languageId === langRecord.id);

        const degree = item.degree !== undefined ? String(item.degree).trim() : existingTrans?.degree;
        const fieldOfStudy = item.fieldOfStudy !== undefined ? String(item.fieldOfStudy).trim() : existingTrans?.fieldOfStudy;
        const grade = item.grade !== undefined ? (item.grade ? String(item.grade).trim() : null) : (existingTrans?.grade || null);
        const description = item.description !== undefined ? (item.description ? String(item.description).trim() : null) : (existingTrans?.description || null);
        const status = item.status && VALID_STATUSES.includes(item.status) ? item.status : (existingTrans?.status || "DRAFT");

        if (code === "fa" && (!degree || !fieldOfStudy)) {
          if (!degree) fieldErrors.fa_degree = "PERSIAN_DEGREE_REQUIRED";
          if (!fieldOfStudy) fieldErrors.fa_fieldOfStudy = "PERSIAN_FIELD_OF_STUDY_REQUIRED";
        }

        if (degree && fieldOfStudy) {
          processedTranslations.push({
            languageId: langRecord.id,
            degree,
            fieldOfStudy,
            grade,
            description,
            status,
          });
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const result = await adminExperienceRepository.runInTransaction(async (tx) => {
        const updated = await adminExperienceRepository.updateEducation(
          existing.id,
          {
            institution,
            logoAssetId: payload.logoAssetId !== undefined ? (payload.logoAssetId || null) : existing.logoAssetId,
            logoUrl: payload.logoUrl !== undefined ? (payload.logoUrl ? String(payload.logoUrl).trim() : null) : existing.logoUrl,
            startDate,
            endDate,
            isCurrent,
            displayOrder,
            translations: processedTranslations,
          },
          tx
        );

        await adminExperienceRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_EDUCATION",
            entityId: existing.id,
            details: { institution, updatedFields: Object.keys(payload) },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.experience.service] Error in updateEducation:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update education" };
    }
  },

  async deleteEducation(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminExperienceRepository.findEducationById(id.trim());
    if (!existing) return { ok: false, code: "EDUCATION_NOT_FOUND" };

    try {
      const result = await adminExperienceRepository.runInTransaction(async (tx) => {
        const deleted = await adminExperienceRepository.deleteEducation(existing.id, tx);

        await adminExperienceRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_EDUCATION",
            entityId: existing.id,
            details: { institution: existing.institution },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.experience.service] Error in deleteEducation:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete education" };
    }
  },
};
