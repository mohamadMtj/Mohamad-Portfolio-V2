import { prisma } from "../../lib/prisma.js";

export const adminSkillsRepository = {
  // ── Skill Categories ───────────────────────────────────────────────────────

  async findAllSkillCategories() {
    return prisma.skillCategory.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      include: {
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true, direction: true } },
          },
        },
        _count: {
          select: { skills: true },
        },
      },
    });
  },

  async findSkillCategoryById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.skillCategory.findUnique({
      where: { id },
      include: {
        translations: {
          include: {
            language: { select: { id: true, code: true, name: true, direction: true } },
          },
        },
        skills: {
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          include: {
            technology: { select: { id: true, name: true, slug: true, icon: true } },
          },
        },
        _count: {
          select: { skills: true },
        },
      },
    });
  },

  async findSkillCategoryBySlug(slug) {
    if (!slug || typeof slug !== "string") return null;
    return prisma.skillCategory.findUnique({
      where: { slug: slug.trim().toLowerCase() },
    });
  },

  async countSkillsInCategory(categoryId) {
    if (!categoryId || typeof categoryId !== "string") return 0;
    return prisma.skill.count({
      where: { categoryId },
    });
  },

  async createSkillCategory(data, tx = prisma) {
    return tx.skillCategory.create({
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

  async updateSkillCategory(id, data, tx = prisma) {
    if (Array.isArray(data.translations) && data.translations.length > 0) {
      for (const t of data.translations) {
        await tx.skillCategoryTranslation.upsert({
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

    return tx.skillCategory.update({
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

  async deleteSkillCategory(id, tx = prisma) {
    return tx.skillCategory.delete({
      where: { id },
      select: { id: true, slug: true },
    });
  },

  // ── Skills ─────────────────────────────────────────────────────────────────

  async findAllSkills({ categoryId = null, search = null } = {}) {
    const where = {};
    if (categoryId) where.categoryId = categoryId;
    if (search && typeof search === "string" && search.trim()) {
      where.name = { contains: search.trim(), mode: "insensitive" };
    }

    return prisma.skill.findMany({
      where,
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        category: {
          include: {
            translations: {
              where: { language: { code: "fa" } },
              select: { name: true },
            },
          },
        },
        technology: {
          select: { id: true, name: true, slug: true, icon: true },
        },
      },
    });
  },

  async findSkillById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.skill.findUnique({
      where: { id },
      include: {
        category: {
          include: {
            translations: {
              where: { language: { code: "fa" } },
              select: { name: true },
            },
          },
        },
        technology: {
          select: { id: true, name: true, slug: true, icon: true },
        },
      },
    });
  },

  async findSkillByNameAndCategory(categoryId, name) {
    if (!categoryId || !name) return null;
    return prisma.skill.findUnique({
      where: {
        categoryId_name: {
          categoryId,
          name: name.trim(),
        },
      },
    });
  },

  async createSkill(data, tx = prisma) {
    return tx.skill.create({
      data: {
        name: data.name,
        categoryId: data.categoryId,
        technologyId: data.technologyId || null,
        proficiency: data.proficiency !== undefined ? data.proficiency : null,
        icon: data.icon || null,
        isFeatured: Boolean(data.isFeatured),
        displayOrder: data.displayOrder ?? 0,
      },
      include: {
        category: true,
        technology: true,
      },
    });
  },

  async updateSkill(id, data, tx = prisma) {
    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
    if (data.technologyId !== undefined) updateData.technologyId = data.technologyId || null;
    if (data.proficiency !== undefined) updateData.proficiency = data.proficiency;
    if (data.icon !== undefined) updateData.icon = data.icon || null;
    if (data.isFeatured !== undefined) updateData.isFeatured = Boolean(data.isFeatured);
    if (data.displayOrder !== undefined) updateData.displayOrder = data.displayOrder;

    return tx.skill.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        technology: true,
      },
    });
  },

  async deleteSkill(id, tx = prisma) {
    return tx.skill.delete({
      where: { id },
      select: { id: true, name: true },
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
        entityType: "Skill/SkillCategory",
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
