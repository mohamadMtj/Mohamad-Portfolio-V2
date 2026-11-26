import { prisma } from "../../lib/prisma.js";

export const adminProfileRepository = {
  async getProfile() {
    let profile = await prisma.profile.findFirst({
      include: {
        avatarAsset: {
          select: { id: true, fileName: true, fileUrl: true, altText: true },
        },
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true, direction: true } },
          },
        },
        socialLinks: {
          orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    // If no profile exists yet, create an initial default profile
    if (!profile) {
      const enabledLangs = await prisma.language.findMany({ where: { isEnabled: true } });
      profile = await prisma.profile.create({
        data: {
          isAvailableForHire: true,
          translations: {
            create: enabledLangs.map((lang) => ({
              languageId: lang.id,
              fullName: lang.code === "fa" ? "محمد ترابی" : "Mohamad Torabi",
              title: lang.code === "fa" ? "توسعه‌دهنده فول‌استک" : "Full-Stack Engineer",
              bio: lang.code === "fa" ? "توسعه‌دهنده نرم‌افزار و معمار سیستم" : "Software Engineer & Architect",
            })),
          },
        },
        include: {
          avatarAsset: true,
          translations: {
            include: { language: true },
          },
          socialLinks: true,
        },
      });
    }

    return profile;
  },

  async updateProfile(id, data, tx = prisma) {
    // 1. Upsert translations
    if (Array.isArray(data.translations) && data.translations.length > 0) {
      for (const t of data.translations) {
        await tx.profileTranslation.upsert({
          where: {
            profileId_languageId: {
              profileId: id,
              languageId: t.languageId,
            },
          },
          create: {
            profileId: id,
            languageId: t.languageId,
            fullName: t.fullName,
            title: t.title,
            bio: t.bio,
            aboutMarkdown: t.aboutMarkdown || null,
          },
          update: {
            fullName: t.fullName !== undefined ? t.fullName : undefined,
            title: t.title !== undefined ? t.title : undefined,
            bio: t.bio !== undefined ? t.bio : undefined,
            aboutMarkdown: t.aboutMarkdown !== undefined ? t.aboutMarkdown : undefined,
          },
        });
      }
    }

    // 2. Synchronize Social Links
    if (Array.isArray(data.socialLinks)) {
      await tx.socialLink.deleteMany({ where: { profileId: id } });
      if (data.socialLinks.length > 0) {
        await tx.socialLink.createMany({
          data: data.socialLinks.map((s, index) => ({
            profileId: id,
            platform: s.platform,
            url: s.url,
            icon: s.icon || null,
            displayOrder: s.displayOrder !== undefined ? s.displayOrder : index,
            isActive: s.isActive !== undefined ? Boolean(s.isActive) : true,
          })),
        });
      }
    }

    // 3. Update core profile fields
    const updateData = {};
    if (data.email !== undefined) updateData.email = data.email || null;
    if (data.phone !== undefined) updateData.phone = data.phone || null;
    if (data.location !== undefined) updateData.location = data.location || null;
    if (data.avatarAssetId !== undefined) updateData.avatarAssetId = data.avatarAssetId || null;
    if (data.avatarUrl !== undefined) updateData.avatarUrl = data.avatarUrl || null;
    if (data.isAvailableForHire !== undefined) updateData.isAvailableForHire = Boolean(data.isAvailableForHire);

    return tx.profile.update({
      where: { id },
      data: updateData,
      include: {
        avatarAsset: true,
        translations: {
          include: { language: true },
        },
        socialLinks: {
          orderBy: { displayOrder: "asc" },
        },
      },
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
        entityType: "Profile",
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
