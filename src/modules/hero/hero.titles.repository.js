import { prisma } from "../../lib/prisma.js";
import { HERO_JOB_TITLES_SETTING_KEY } from "./hero.titles.js";

/**
 * Persistence repository for CMS-managed Hero Job Titles using the existing
 * PostgreSQL `SiteSetting` table (`key = "hero_job_titles"`).
 */
export const heroTitlesRepository = {
  async findSetting() {
    return prisma.siteSetting.findUnique({
      where: { key: HERO_JOB_TITLES_SETTING_KEY },
      select: {
        id: true,
        key: true,
        value: true,
        isPublic: true,
        updatedAt: true,
      },
    });
  },

  async saveSetting(serializedValue, { adminId, ipAddress = null, details = {} } = {}) {
    return prisma.$transaction(async (tx) => {
      const setting = await tx.siteSetting.upsert({
        where: { key: HERO_JOB_TITLES_SETTING_KEY },
        create: {
          key: HERO_JOB_TITLES_SETTING_KEY,
          value: serializedValue,
          description: "CMS-managed bilingual Hero job titles and shared rotation interval",
          isPublic: true,
        },
        update: {
          value: serializedValue,
          isPublic: true,
        },
        select: {
          id: true,
          key: true,
          value: true,
          isPublic: true,
          updatedAt: true,
        },
      });

      await tx.activityLog.create({
        data: {
          adminId: adminId || null,
          action: "UPDATE_HERO_JOB_TITLES",
          entityType: "SiteSetting",
          entityId: setting.id,
          details: JSON.stringify(details),
          ipAddress,
        },
      });

      return setting;
    });
  },
};

export default heroTitlesRepository;
