import { prisma } from "../../lib/prisma.js";

export const adminContactRepository = {
  // ── Contact Messages ───────────────────────────────────────────────────────

  async findMessages({ status = null, search = null, page = 1, limit = 20 } = {}) {
    const where = {};
    if (status && ["UNREAD", "READ", "REPLIED", "ARCHIVED", "SPAM"].includes(status)) {
      where.status = status;
    }
    if (search && typeof search === "string" && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
        { subject: { contains: q, mode: "insensitive" } },
        { message: { contains: q, mode: "insensitive" } },
      ];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    const [messages, total] = await Promise.all([
      prisma.contactMessage.findMany({
        where,
        orderBy: [{ createdAt: "desc" }],
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      }),
      prisma.contactMessage.count({ where }),
    ]);

    return {
      messages,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  },

  async findMessageById(id) {
    if (!id || typeof id !== "string") return null;
    return prisma.contactMessage.findUnique({
      where: { id },
    });
  },

  async updateMessageStatus(id, status, tx = prisma) {
    return tx.contactMessage.update({
      where: { id },
      data: { status },
    });
  },

  async deleteMessage(id, tx = prisma) {
    return tx.contactMessage.delete({
      where: { id },
      select: { id: true, email: true },
    });
  },

  async countUnreadMessages() {
    return prisma.contactMessage.count({
      where: { status: "UNREAD" },
    });
  },

  // ── Notifications ──────────────────────────────────────────────────────────

  async findNotifications({ limit = 20, unreadOnly = false } = {}) {
    const where = unreadOnly ? { isRead: false } : {};
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    return prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: safeLimit,
    });
  },

  async markNotificationAsRead(id, tx = prisma) {
    return tx.notification.update({
      where: { id },
      data: { isRead: true },
    });
  },

  async markAllNotificationsAsRead(tx = prisma) {
    return tx.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
  },

  async countUnreadNotifications() {
    return prisma.notification.count({
      where: { isRead: false },
    });
  },

  async createActivityLog({ adminId, action, entityId, details, ipAddress = null }, tx = prisma) {
    return tx.activityLog.create({
      data: {
        adminId,
        action,
        entityType: "ContactMessage",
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
