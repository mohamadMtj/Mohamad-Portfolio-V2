import { adminProfileRepository } from "./admin.profile.repository.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const adminProfileService = {
  async getProfile() {
    try {
      const profile = await adminProfileRepository.getProfile();
      return { ok: true, data: profile };
    } catch (e) {
      console.error("[admin.profile.service] Error in getProfile:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch profile" };
    }
  },

  async updateProfile(payload, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!payload || typeof payload !== "object") {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload" };
    }

    const fieldErrors = {};

    let email = null;
    if (payload.email) {
      const clean = String(payload.email).trim().toLowerCase();
      if (!EMAIL_REGEX.test(clean)) {
        fieldErrors.email = "EMAIL_INVALID";
      } else {
        email = clean;
      }
    }

    const phone = payload.phone ? String(payload.phone).trim() : null;
    const location = payload.location ? String(payload.location).trim() : null;
    const isAvailableForHire = payload.isAvailableForHire !== undefined ? Boolean(payload.isAvailableForHire) : true;
    const avatarAssetId = payload.avatarAssetId ? String(payload.avatarAssetId).trim() : null;
    const avatarUrl = payload.avatarUrl ? String(payload.avatarUrl).trim() : null;

    const enabledLanguages = await adminProfileRepository.findEnabledLanguages();
    const langMapByCode = new Map(enabledLanguages.map((l) => [l.code, l]));

    const processedTranslations = [];
    if (Array.isArray(payload.translations)) {
      const faItem = payload.translations.find((t) => (t.languageCode || t.code) === "fa");
      if (!faItem || !faItem.fullName || !faItem.fullName.trim()) {
        fieldErrors.fa_fullName = "PERSIAN_NAME_REQUIRED";
      }
      if (!faItem || !faItem.title || !faItem.title.trim()) {
        fieldErrors.fa_title = "PERSIAN_TITLE_REQUIRED";
      }
      if (!faItem || !faItem.bio || !faItem.bio.trim()) {
        fieldErrors.fa_bio = "PERSIAN_BIO_REQUIRED";
      }

      for (const item of payload.translations) {
        const code = item.languageCode || item.code;
        if (!code || !langMapByCode.has(code)) continue;

        const langRecord = langMapByCode.get(code);
        const fullName = item.fullName ? String(item.fullName).trim() : "";
        const title = item.title ? String(item.title).trim() : "";
        const bio = item.bio ? String(item.bio).trim() : "";
        const aboutMarkdown = item.aboutMarkdown !== undefined ? (item.aboutMarkdown ? String(item.aboutMarkdown) : null) : undefined;

        if (fullName && title && bio) {
          processedTranslations.push({
            languageId: langRecord.id,
            fullName,
            title,
            bio,
            aboutMarkdown,
          });
        }
      }
    }

    const processedSocialLinks = [];
    if (Array.isArray(payload.socialLinks)) {
      for (let i = 0; i < payload.socialLinks.length; i++) {
        const s = payload.socialLinks[i];
        const platform = s.platform ? String(s.platform).trim() : "";
        const url = s.url ? String(s.url).trim() : "";
        if (!platform || !url) continue;

        processedSocialLinks.push({
          platform,
          url,
          icon: s.icon ? String(s.icon).trim() : null,
          displayOrder: s.displayOrder !== undefined ? parseInt(s.displayOrder, 10) : i,
          isActive: s.isActive !== undefined ? Boolean(s.isActive) : true,
        });
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { ok: false, code: "VALIDATION_ERROR", fieldErrors };
    }

    try {
      const currentProfile = await adminProfileRepository.getProfile();

      const result = await adminProfileRepository.runInTransaction(async (tx) => {
        const updated = await adminProfileRepository.updateProfile(
          currentProfile.id,
          {
            email,
            phone,
            location,
            isAvailableForHire,
            avatarAssetId,
            avatarUrl,
            translations: processedTranslations,
            socialLinks: processedSocialLinks,
          },
          tx
        );

        await adminProfileRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_PROFILE",
            entityId: currentProfile.id,
            details: { updatedFields: Object.keys(payload) },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.profile.service] Error in updateProfile:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update profile" };
    }
  },
};
