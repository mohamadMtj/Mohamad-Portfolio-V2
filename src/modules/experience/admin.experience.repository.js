import { prisma } from "../../lib/prisma.js";

export const adminExperienceRepository = {
  // ── Professional Experience ────────────────────────────────────────────────

  async findAllExperiences() {
    return prisma.experience.findMany({
      orderBy: [{ displayOrder: "asc" }, { startDate: "desc" }],
      include: {
        logoAsset: {
          select: { id: true, fileName: true, fileUrl: true, altText: true },
        },
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true, direction: true } },
          },
        },
      },
    });
  },

  async findExperienceById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.experience.findUnique({
      where: { id },
      include: {
        logoAsset: {
          select: { id: true, fileName: true, fileUrl: true, altText: true },
        },
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true, direction: true } },
          },
        },
      },
    });
  },

  async createExperience(data, tx = prisma) {
    return tx.experience.create({
      data: {
        company: data.company,
        companyUrl: data.companyUrl || null,
        logoAssetId: data.logoAssetId || null,
        logoUrl: data.logoUrl || null,
        employmentType: data.employmentType || null,
        startDate: data.startDate,
        endDate: data.endDate || null,
        isCurrent: Boolean(data.isCurrent),
        displayOrder: data.displayOrder ?? 0,
        translations: Array.isArray(data.translations) && data.translations.length > 0
          ? {
              create: data.translations.map((t) => ({
                languageId: t.languageId,
                position: t.position,
                location: t.location || null,
                description: t.description || null,
                status: t.status || "DRAFT",
              })),
            }
          : undefined,
      },
      include: {
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });
  },

  async updateExperience(id, data, tx = prisma) {
    if (Array.isArray(data.translations) && data.translations.length > 0) {
      for (const t of data.translations) {
        await tx.experienceTranslation.upsert({
          where: {
            experienceId_languageId: {
              experienceId: id,
              languageId: t.languageId,
            },
          },
          create: {
            experienceId: id,
            languageId: t.languageId,
            position: t.position,
            location: t.location || null,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
          update: {
            position: t.position,
            location: t.location !== undefined ? t.location : undefined,
            description: t.description !== undefined ? t.description : undefined,
            status: t.status || undefined,
          },
        });
      }
    }

    const updateData = {};
    if (data.company !== undefined) updateData.company = data.company;
    if (data.companyUrl !== undefined) updateData.companyUrl = data.companyUrl || null;
    if (data.logoAssetId !== undefined) updateData.logoAssetId = data.logoAssetId || null;
    if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl || null;
    if (data.employmentType !== undefined) updateData.employmentType = data.employmentType || null;
    if (data.startDate !== undefined) updateData.startDate = data.startDate;
    if (data.endDate !== undefined) updateData.endDate = data.endDate;
    if (data.isCurrent !== undefined) updateData.isCurrent = Boolean(data.isCurrent);
    if (data.displayOrder !== undefined) updateData.displayOrder = data.displayOrder;

    return tx.experience.update({
      where: { id },
      data: updateData,
      include: {
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });
  },

  async deleteExperience(id, tx = prisma) {
    return tx.experience.delete({
      where: { id },
      select: { id: true, company: true },
    });
  },

  // ── Education Records ──────────────────────────────────────────────────────

  async findAllEducations() {
    return prisma.education.findMany({
      orderBy: [{ displayOrder: "asc" }, { startDate: "desc" }],
      include: {
        logoAsset: {
          select: { id: true, fileName: true, fileUrl: true, altText: true },
        },
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true, direction: true } },
          },
        },
      },
    });
  },

  async findEducationById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.education.findUnique({
      where: { id },
      include: {
        logoAsset: {
          select: { id: true, fileName: true, fileUrl: true, altText: true },
        },
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true, direction: true } },
          },
        },
      },
    });
  },

  async createEducation(data, tx = prisma) {
    return tx.education.create({
      data: {
        institution: data.institution,
        logoAssetId: data.logoAssetId || null,
        logoUrl: data.logoUrl || null,
        startDate: data.startDate,
        endDate: data.endDate || null,
        isCurrent: Boolean(data.isCurrent),
        displayOrder: data.displayOrder ?? 0,
        translations: Array.isArray(data.translations) && data.translations.length > 0
          ? {
              create: data.translations.map((t) => ({
                languageId: t.languageId,
                degree: t.degree,
                fieldOfStudy: t.fieldOfStudy,
                grade: t.grade || null,
                description: t.description || null,
                status: t.status || "DRAFT",
              })),
            }
          : undefined,
      },
      include: {
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });
  },

  async updateEducation(id, data, tx = prisma) {
    if (Array.isArray(data.translations) && data.translations.length > 0) {
      for (const t of data.translations) {
        await tx.educationTranslation.upsert({
          where: {
            educationId_languageId: {
              educationId: id,
              languageId: t.languageId,
            },
          },
          create: {
            educationId: id,
            languageId: t.languageId,
            degree: t.degree,
            fieldOfStudy: t.fieldOfStudy,
            grade: t.grade || null,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
          update: {
            degree: t.degree,
            fieldOfStudy: t.fieldOfStudy,
            grade: t.grade !== undefined ? t.grade : undefined,
            description: t.description !== undefined ? t.description : undefined,
            status: t.status || undefined,
          },
        });
      }
    }

    const updateData = {};
    if (data.institution !== undefined) updateData.institution = data.institution;
    if (data.logoAssetId !== undefined) updateData.logoAssetId = data.logoAssetId || null;
    if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl || null;
    if (data.startDate !== undefined) updateData.startDate = data.startDate;
    if (data.endDate !== undefined) updateData.endDate = data.endDate;
    if (data.isCurrent !== undefined) updateData.isCurrent = Boolean(data.isCurrent);
    if (data.displayOrder !== undefined) updateData.displayOrder = data.displayOrder;

    return tx.education.update({
      where: { id },
      data: updateData,
      include: {
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });
  },

  async deleteEducation(id, tx = prisma) {
    return tx.education.delete({
      where: { id },
      select: { id: true, institution: true },
    });
  },

  async findEnabledLanguages() {
    return prisma.language.findMany({
      where: { isEnabled: true },
      orderBy: { displayOrder: "asc" },
      select: { id: true, code: true, name: true, direction: true },
    });
  },

  async createActivityLog({ adminId, action, entityId, details, ipAddress = null }, tx = prisma) {
    return tx.activityLog.create({
      data: {
        adminId,
        action,
        entityType: "Experience/Education",
        entityId,
        details: typeof details === "string" ? details : JSON.stringify(details),
        ipAddress,
      },
    });
  },

  async runInTransaction(callback) {
    return prisma.$transaction(callback);
  },
};
