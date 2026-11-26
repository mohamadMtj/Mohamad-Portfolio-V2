import { prisma } from "../../lib/prisma.js";

export const adminMediaRepository = {
  async findAllMedia({ search = null, mimeType = null, page = 1, limit = 20 } = {}) {
    const where = {};
    if (mimeType && typeof mimeType === "string" && mimeType.trim()) {
      where.mimeType = { startsWith: mimeType.trim() };
    }
    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim();
      where.OR = [
        { fileName: { contains: q, mode: "insensitive" } },
        { originalName: { contains: q, mode: "insensitive" } },
        { altText: { contains: q, mode: "insensitive" } },
      ];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [media, total] = await Promise.all([
      prisma.mediaAsset.findMany({
        where,
        orderBy: [{ createdAt: "desc" }],
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      prisma.mediaAsset.count({ where }),
    ]);

    return {
      media,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  },

  async findMediaById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.mediaAsset.findUnique({
      where: { id },
    });
  },

  async countMediaReferences(id) {
    if (!id || typeof id !== "string") {
      return { total: 0, profileAvatars: 0, projectFeatured: 0, projectGallery: 0, experienceLogos: 0, educationLogos: 0 };
    }

    const [profileAvatars, projectFeatured, projectGallery, experienceLogos, educationLogos] = await Promise.all([
      prisma.profile.count({ where: { avatarAssetId: id } }),
      prisma.project.count({ where: { featuredImageAssetId: id } }),
      prisma.projectImage.count({ where: { mediaAssetId: id } }),
      prisma.experience.count({ where: { logoAssetId: id } }),
      prisma.education.count({ where: { logoAssetId: id } }),
    ]);

    const total = profileAvatars + projectFeatured + projectGallery + experienceLogos + educationLogos;

    return {
      total,
      profileAvatars,
      projectFeatured,
      projectGallery,
      experienceLogos,
      educationLogos,
    };
  },

  async createMedia(data, tx = prisma) {
    return tx.mediaAsset.create({
      data: {
        fileName: data.fileName,
        originalName: data.originalName,
        mimeType: data.mimeType,
        fileSize: data.fileSize,
        fileUrl: data.fileUrl,
        altText: data.altText || null,
      },
    });
  },

  async updateMedia(id, data, tx = prisma) {
    const updateData = {};
    if (data.altText !== undefined) updateData.altText = data.altText || null;
    if (data.originalName !== undefined) updateData.originalName = data.originalName;

    return tx.mediaAsset.update({
      where: { id },
      data: updateData,
    });
  },

  async deleteMedia(id, tx = prisma) {
    return tx.mediaAsset.delete({
      where: { id },
      select: { id: true, fileName: true, fileUrl: true },
    });
  },

  async createActivityLog({ adminId, action, entityId, details, ipAddress = null }, tx = prisma) {
    return tx.activityLog.create({
      data: {
        adminId,
        action,
        entityType: "MediaAsset",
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
