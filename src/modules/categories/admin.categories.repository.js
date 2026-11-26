import { prisma } from "../../lib/prisma.js";

export const adminCategoriesRepository = {
  /**
   * Retrieves all project categories with their translations, language details,
   * and count of linked projects.
   */
  async findAllCategories() {
    return prisma.projectCategory.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      include: {
        translations: {
          include: {
            language: {
              select: { id: true, code: true, name: true, direction: true },
            },
          },
        },
        _count: {
          select: { projects: true },
        },
      },
    });
  },

  async findCategoryById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.projectCategory.findUnique({
      where: { id },
      include: {
        translations: {
          include: {
            language: {
              select: { id: true, code: true, name: true, direction: true },
            },
          },
        },
        _count: {
          select: { projects: true },
        },
      },
    });
  },

  async findCategoryBySlug(slug) {
    if (!slug || typeof slug !== "string") return null;
    return prisma.projectCategory.findUnique({
      where: { slug: slug.trim().toLowerCase() },
    });
  },

  async countProjectsUsingCategory(categoryId) {
    if (!categoryId || typeof categoryId !== "string") return 0;
    return prisma.project.count({
      where: { categoryId },
    });
  },

  async createCategory(data, tx = prisma) {
    return tx.projectCategory.create({
      data: {
        slug: data.slug,
        displayOrder: data.displayOrder ?? 0,
        translations: Array.isArray(data.translations) && data.translations.length > 0
          ? {
              create: data.translations.map((t) => ({
                languageId: t.languageId,
                name: t.name,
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

  async updateCategory(id, data, tx = prisma) {
    if (Array.isArray(data.translations) && data.translations.length > 0) {
      for (const t of data.translations) {
        await tx.projectCategoryTranslation.upsert({
          where: {
            categoryId_languageId: {
              categoryId: id,
              languageId: t.languageId,
            },
          },
          create: {
            categoryId: id,
            languageId: t.languageId,
            name: t.name,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
          update: {
            name: t.name,
            description: t.description !== undefined ? t.description : undefined,
            status: t.status || undefined,
          },
        });
      }
    }

    const updateData = {};
    if (data.slug !== undefined) updateData.slug = data.slug;
    if (data.displayOrder !== undefined) updateData.displayOrder = data.displayOrder;

    return tx.projectCategory.update({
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

  async deleteCategory(id, tx = prisma) {
    return tx.projectCategory.delete({
      where: { id },
      select: { id: true, slug: true },
    });
  },

  // ── Technology Catalog Operations ──────────────────────────────────────────

  async findAllTechnologies() {
    return prisma.technology.findMany({
      orderBy: [{ name: "asc" }, { createdAt: "desc" }],
      include: {
        _count: {
          select: {
            projectTechnologies: true,
            skills: true,
          },
        },
      },
    });
  },

  async findTechnologyById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.technology.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            projectTechnologies: true,
            skills: true,
          },
        },
      },
    });
  },

  async findTechnologyBySlug(slug) {
    if (!slug || typeof slug !== "string") return null;
    return prisma.technology.findUnique({
      where: { slug: slug.trim().toLowerCase() },
    });
  },

  async findTechnologyByName(name) {
    if (!name || typeof name !== "string") return null;
    return prisma.technology.findUnique({
      where: { name: name.trim() },
    });
  },

  async countProjectsUsingTechnology(technologyId) {
    if (!technologyId || typeof technologyId !== "string") return 0;
    return prisma.projectTechnology.count({
      where: { technologyId },
    });
  },

  async countSkillsUsingTechnology(technologyId) {
    if (!technologyId || typeof technologyId !== "string") return 0;
    return prisma.skill.count({
      where: { technologyId },
    });
  },

  async createTechnology(data, tx = prisma) {
    return tx.technology.create({
      data: {
        name: data.name,
        slug: data.slug,
        icon: data.icon || null,
        category: data.category || null,
      },
    });
  },

  async updateTechnology(id, data, tx = prisma) {
    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.slug !== undefined) updateData.slug = data.slug;
    if (data.icon !== undefined) updateData.icon = data.icon || null;
    if (data.category !== undefined) updateData.category = data.category || null;

    return tx.technology.update({
      where: { id },
      data: updateData,
    });
  },

  async deleteTechnology(id, tx = prisma) {
    return tx.technology.delete({
      where: { id },
      select: { id: true, name: true, slug: true },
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
        entityType: "Category/Technology",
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
