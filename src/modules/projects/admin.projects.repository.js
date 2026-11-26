import { prisma } from "../../lib/prisma.js";

/**
 * Admin Projects Repository (Data Access Layer - Server Only)
 * Encapsulates all relational Prisma queries and atomic transaction mutations
 * for project administration.
 */

export const adminProjectsRepository = {
  /**
   * Retrieves a paginated list of projects with filter and search criteria.
   *
   * @param {Object} options
   * @param {number} [options.page=1]
   * @param {number} [options.limit=10]
   * @param {string} [options.search]
   * @param {string} [options.categoryId]
   * @param {boolean} [options.isFeatured]
   * @param {string} [options.status] - "DRAFT" | "PUBLISHED" | "ARCHIVED"
   * @param {string} [options.locale] - "fa" | "en"
   * @param {string} [options.sortBy="displayOrder"]
   * @param {"asc"|"desc"} [options.sortOrder="asc"]
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<{projects: Array<Object>, total: number, page: number, limit: number, totalPages: number}>}
   */
  async listProjects(
    {
      page = 1,
      limit = 10,
      search,
      categoryId,
      isFeatured,
      status,
      locale,
      sortBy = "displayOrder",
      sortOrder = "asc",
    } = {},
    tx = prisma
  ) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (safePage - 1) * safeLimit;

    const where = {};

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (typeof isFeatured === "boolean") {
      where.isFeatured = isFeatured;
    }

    if (search && typeof search === "string" && search.trim()) {
      const term = search.trim();
      where.OR = [
        { slug: { contains: term, mode: "insensitive" } },
        {
          translations: {
            some: {
              title: { contains: term, mode: "insensitive" },
            },
          },
        },
      ];
    }

    if (status) {
      const statusCondition = { status };
      if (locale) {
        statusCondition.language = { code: locale };
      }

      if (where.translations) {
        where.translations.some = {
          ...where.translations.some,
          ...statusCondition,
        };
      } else {
        where.translations = { some: statusCondition };
      }
    }

    const validSortFields = ["displayOrder", "createdAt", "updatedAt"];
    const sortField = validSortFields.includes(sortBy) ? sortBy : "displayOrder";
    const direction = sortOrder === "desc" ? "desc" : "asc";

    const orderBy = [
      { [sortField]: direction },
      ...(sortField !== "createdAt" ? [{ createdAt: "desc" }] : []),
      { id: "asc" },
    ];

    const [projects, total] = await Promise.all([
      tx.project.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy,
        select: {
          id: true,
          slug: true,
          isFeatured: true,
          displayOrder: true,
          featuredImageUrl: true,
          createdAt: true,
          updatedAt: true,
          category: {
            select: {
              id: true,
              slug: true,
              translations: {
                select: {
                  language: { select: { code: true } },
                  name: true,
                },
              },
            },
          },
          translations: {
            select: {
              id: true,
              title: true,
              status: true,
              language: { select: { id: true, code: true } },
            },
          },
          _count: {
            select: {
              technologies: true,
              images: true,
            },
          },
        },
      }),
      tx.project.count({ where }),
    ]);

    const totalPages = Math.ceil(total / safeLimit) || 1;

    return {
      projects,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages,
    };
  },

  /**
   * Retrieves full project details for the admin CMS by project ID.
   *
   * @param {string} id
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Object|null>}
   */
  async findProjectById(id, tx = prisma) {
    if (!id || typeof id !== "string") return null;

    return tx.project.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        categoryId: true,
        featuredImageAssetId: true,
        featuredImageUrl: true,
        demoUrl: true,
        githubUrl: true,
        isFeatured: true,
        displayOrder: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: {
            id: true,
            slug: true,
            translations: {
              select: {
                id: true,
                name: true,
                language: { select: { code: true } },
              },
            },
          },
        },
        featuredImageAsset: {
          select: {
            id: true,
            fileName: true,
            originalName: true,
            mimeType: true,
            fileSize: true,
            fileUrl: true,
            altText: true,
          },
        },
        translations: {
          select: {
            id: true,
            languageId: true,
            title: true,
            shortDescription: true,
            fullContent: true,
            status: true,
            language: {
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
          },
        },
        technologies: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            displayOrder: true,
            technologyId: true,
            technology: {
              select: {
                id: true,
                name: true,
                slug: true,
                icon: true,
                category: true,
              },
            },
          },
        },
        images: {
          orderBy: { displayOrder: "asc" },
          select: {
            id: true,
            imageUrl: true,
            caption: true,
            displayOrder: true,
            mediaAssetId: true,
            mediaAsset: {
              select: {
                id: true,
                fileName: true,
                fileUrl: true,
                altText: true,
              },
            },
          },
        },
      },
    });
  },

  /**
   * Finds a project by slug, optionally excluding an existing ID.
   * Used for slug collision checks.
   *
   * @param {string} slug
   * @param {string|null} [excludeId=null]
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Object|null>}
   */
  async findProjectBySlug(slug, excludeId = null, tx = prisma) {
    if (!slug || typeof slug !== "string") return null;

    return tx.project.findFirst({
      where: {
        slug,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: {
        id: true,
        slug: true,
      },
    });
  },

  /**
   * Looks up a category by ID.
   *
   * @param {string} categoryId
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Object|null>}
   */
  async findCategoryById(categoryId, tx = prisma) {
    if (!categoryId || typeof categoryId !== "string") return null;

    return tx.projectCategory.findUnique({
      where: { id: categoryId },
      select: { id: true, slug: true },
    });
  },

  /**
   * Retrieves all project categories with their translations for CMS filters and forms.
   *
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Array<Object>>}
   */
  async findCategories(tx = prisma) {
    return tx.projectCategory.findMany({
      select: {
        id: true,
        slug: true,
        displayOrder: true,
        translations: {
          select: {
            id: true,
            name: true,
            language: {
              select: {
                id: true,
                code: true,
              },
            },
          },
        },
      },
      orderBy: { displayOrder: "asc" },
    });
  },

  /**
   * Retrieves all technologies for CMS forms and filters with deterministic ordering.
   *
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Array<Object>>}
   */
  async findTechnologies(tx = prisma) {
    return tx.technology.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
      },
      orderBy: [
        { name: "asc" },
        { id: "asc" },
      ],
    });
  },

  /**
   * Retrieves technology records matching the given IDs.
   *
   * @param {Array<string>} technologyIds
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Array<Object>>}
   */
  async findTechnologiesByIds(technologyIds, tx = prisma) {
    if (!Array.isArray(technologyIds) || technologyIds.length === 0) return [];

    return tx.technology.findMany({
      where: { id: { in: technologyIds } },
      select: { id: true, name: true, slug: true },
    });
  },

  /**
   * Finds a MediaAsset record by ID for validating featured cover associations.
   *
   * @param {string} id
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   */
  async findMediaAssetById(id, tx = prisma) {
    if (!id || typeof id !== "string") return null;

    return tx.mediaAsset.findUnique({
      where: { id },
      select: {
        id: true,
        mimeType: true,
        fileUrl: true,
      },
    });
  },

  /**
   * Retrieves all enabled languages ordered by displayOrder.
   *
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Array<Object>>}
   */
  async findEnabledLanguages(tx = prisma) {
    return tx.language.findMany({
      where: { isEnabled: true },
      select: {
        id: true,
        code: true,
        name: true,
        isDefault: true,
        direction: true,
      },
      orderBy: { displayOrder: "asc" },
    });
  },

  /**
   * Creates a new project with its translations and technology relations.
   *
   * @param {Object} data
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Object>}
   */
  async createProject(data, tx = prisma) {
    return tx.project.create({
      data: {
        slug: data.slug,
        categoryId: data.categoryId || null,
        featuredImageAssetId: data.featuredImageAssetId || null,
        featuredImageUrl: data.featuredImageUrl || null,
        demoUrl: data.demoUrl || null,
        githubUrl: data.githubUrl || null,
        isFeatured: Boolean(data.isFeatured),
        displayOrder: data.displayOrder ?? 0,
        startDate: data.startDate || null,
        endDate: data.endDate || null,
        translations: {
          create: data.translations.map((t) => ({
            languageId: t.languageId,
            title: t.title,
            shortDescription: t.shortDescription,
            fullContent: t.fullContent || null,
            status: t.status || "DRAFT",
          })),
        },
        technologies: data.technologyIds?.length
          ? {
              create: data.technologyIds.map((techId, index) => ({
                technologyId: techId,
                displayOrder: index,
              })),
            }
          : undefined,
      },
      select: {
        id: true,
        slug: true,
      },
    });
  },

  /**
   * Updates an existing project, independently updating translations
   * and synchronizing technology relations.
   *
   * @param {string} id
   * @param {Object} data
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Object>}
   */
  async updateProject(id, data, tx = prisma) {
    // 1. Upsert translations independently
    if (Array.isArray(data.translations) && data.translations.length > 0) {
      for (const t of data.translations) {
        await tx.projectTranslation.upsert({
          where: {
            projectId_languageId: {
              projectId: id,
              languageId: t.languageId,
            },
          },
          create: {
            projectId: id,
            languageId: t.languageId,
            title: t.title,
            shortDescription: t.shortDescription,
            fullContent: t.fullContent || null,
            status: t.status || "DRAFT",
          },
          update: {
            title: t.title,
            shortDescription: t.shortDescription,
            fullContent: t.fullContent || null,
            status: t.status || "DRAFT",
          },
        });
      }
    }

    // 2. Synchronize technology associations if provided
    if (Array.isArray(data.technologyIds)) {
      await tx.projectTechnology.deleteMany({
        where: { projectId: id },
      });

      if (data.technologyIds.length > 0) {
        await tx.projectTechnology.createMany({
          data: data.technologyIds.map((techId, index) => ({
            projectId: id,
            technologyId: techId,
            displayOrder: index,
          })),
        });
      }
    }

    // 3. Update core project fields
    const updatePayload = {};
    if (data.slug !== undefined) updatePayload.slug = data.slug;
    if (data.categoryId !== undefined) updatePayload.categoryId = data.categoryId || null;
    if (data.featuredImageAssetId !== undefined) updatePayload.featuredImageAssetId = data.featuredImageAssetId || null;
    if (data.featuredImageUrl !== undefined) updatePayload.featuredImageUrl = data.featuredImageUrl || null;
    if (data.demoUrl !== undefined) updatePayload.demoUrl = data.demoUrl || null;
    if (data.githubUrl !== undefined) updatePayload.githubUrl = data.githubUrl || null;
    if (data.isFeatured !== undefined) updatePayload.isFeatured = Boolean(data.isFeatured);
    if (data.displayOrder !== undefined) updatePayload.displayOrder = data.displayOrder;
    if (data.startDate !== undefined) updatePayload.startDate = data.startDate || null;
    if (data.endDate !== undefined) updatePayload.endDate = data.endDate || null;

    return tx.project.update({
      where: { id },
      data: updatePayload,
      select: {
        id: true,
        slug: true,
      },
    });
  },

  /**
   * Deletes a project by ID. Foreign key cascades automatically remove
   * translations, projectTechnologies, and projectImages without affecting
   * shared technologies or media assets.
   *
   * @param {string} id
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Object>}
   */
  async deleteProject(id, tx = prisma) {
    return tx.project.delete({
      where: { id },
      select: { id: true, slug: true },
    });
  },

  /**
   * Records an audit log entry in the activity_logs table.
   *
   * @param {Object} log
   * @param {string} log.adminId
   * @param {string} log.action
   * @param {string} log.entityId
   * @param {string|Object} log.details
   * @param {string|null} [log.ipAddress=null]
   * @param {import("@prisma/client").PrismaClient} [tx=prisma]
   * @returns {Promise<Object>}
   */
  async createActivityLog({ adminId, action, entityId, details, ipAddress = null }, tx = prisma) {
    return tx.activityLog.create({
      data: {
        adminId,
        action,
        entityType: "Project",
        entityId,
        details: typeof details === "string" ? details : JSON.stringify(details),
        ipAddress,
      },
    });
  },

  /**
   * Executes a callback within a managed Prisma database transaction.
   *
   * @param {(tx: import("@prisma/client").PrismaClient) => Promise<any>} callback
   * @returns {Promise<any>}
   */
  async runInTransaction(callback) {
    return prisma.$transaction(callback);
  },
};
