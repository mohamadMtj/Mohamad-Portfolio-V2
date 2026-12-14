import { revalidatePath } from "next/cache.js";
import {
  cloneInitialHeroJobTitles,
  parseHeroJobTitlesConfig,
  validateHeroJobTitlesPayload,
} from "./hero.titles.js";
import { heroTitlesRepository } from "./hero.titles.repository.js";

export const heroRevalidator = {
  revalidatePath(targetPath) {
    return revalidatePath(targetPath);
  },
};

export function revalidatePublicHeroPages(revalidateFn = heroRevalidator.revalidatePath) {
  for (const targetPath of ["/", "/en"]) {
    try {
      revalidateFn(targetPath);
    } catch (err) {
      if (err?.message?.includes("static generation store missing")) {
        continue;
      }
      console.error("[hero.service] Failed to revalidate path:", targetPath, err?.message);
    }
  }
}

/**
 * Fetches the public Hero Job Titles configuration for SSR homepage rendering.
 * Falls back gracefully to initial bilingual defaults if no record exists or DB is unavailable.
 */
export async function getPublicHeroJobTitles({ repository = heroTitlesRepository } = {}) {
  try {
    const setting = await repository.findSetting();
    return parseHeroJobTitlesConfig(setting?.value);
  } catch (err) {
    console.error("[hero.service] Failed to read public hero job titles:", err?.message);
    return cloneInitialHeroJobTitles();
  }
}

export const adminHeroService = {
  async getHeroJobTitles({ repository = heroTitlesRepository } = {}) {
    try {
      const setting = await repository.findSetting();
      const config = parseHeroJobTitlesConfig(setting?.value);
      return {
        ok: true,
        data: {
          ...config,
          updatedAt: setting?.updatedAt || null,
          hasPersistedSetting: Boolean(setting),
        },
      };
    } catch (err) {
      console.error("[adminHeroService] Error in getHeroJobTitles:", err?.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch Hero job titles" };
    }
  },

  async updateHeroJobTitles(
    payload,
    { adminId, ipAddress = null, repository = heroTitlesRepository, revalidateFn } = {}
  ) {
    if (!adminId) {
      return { ok: false, code: "UNAUTHORIZED" };
    }

    const validation = validateHeroJobTitlesPayload(payload);
    if (!validation.ok) {
      return validation;
    }

    try {
      const serialized = JSON.stringify(validation.data);
      const saved = await repository.saveSetting(serialized, {
        adminId,
        ipAddress,
        details: {
          rotationIntervalSeconds: validation.data.rotationIntervalSeconds,
          faCount: validation.data.locales.fa.rotatingTitles.length,
          enCount: validation.data.locales.en.rotatingTitles.length,
        },
      });

      revalidatePublicHeroPages(revalidateFn);

      return {
        ok: true,
        data: {
          ...parseHeroJobTitlesConfig(saved.value),
          updatedAt: saved.updatedAt || null,
          hasPersistedSetting: true,
        },
      };
    } catch (err) {
      console.error("[adminHeroService] Error in updateHeroJobTitles:", err?.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update Hero job titles" };
    }
  },
};
