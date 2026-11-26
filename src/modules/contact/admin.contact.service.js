import { adminContactRepository } from "./admin.contact.repository.js";

const VALID_STATUSES = ["UNREAD", "READ", "REPLIED", "ARCHIVED", "SPAM"];

export const adminContactService = {
  async getMessages(query = {}) {
    try {
      const result = await adminContactRepository.findMessages(query);
      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.contact.service] Error in getMessages:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch messages" };
    }
  },

  async getMessageById(id) {
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
    try {
      const message = await adminContactRepository.findMessageById(id.trim());
      if (!message) return { ok: false, code: "MESSAGE_NOT_FOUND" };
      return { ok: true, data: message };
    } catch (e) {
      console.error("[admin.contact.service] Error in getMessageById:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch message" };
    }
  },

  async updateMessageStatus(id, { status }, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    if (!status || !VALID_STATUSES.includes(status)) {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid status value" };
    }

    const existing = await adminContactRepository.findMessageById(id.trim());
    if (!existing) return { ok: false, code: "MESSAGE_NOT_FOUND" };

    try {
      const result = await adminContactRepository.runInTransaction(async (tx) => {
        const updated = await adminContactRepository.updateMessageStatus(existing.id, status, tx);

        await adminContactRepository.createActivityLog(
          {
            adminId,
            action: "UPDATE_MESSAGE_STATUS",
            entityId: existing.id,
            details: { previousStatus: existing.status, newStatus: status },
            ipAddress,
          },
          tx
        );

        return updated;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.contact.service] Error in updateMessageStatus:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update message status" };
    }
  },

  async deleteMessage(id, { adminId, ipAddress = null } = {}) {
    if (!adminId) return { ok: false, code: "UNAUTHORIZED" };
    if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };

    const existing = await adminContactRepository.findMessageById(id.trim());
    if (!existing) return { ok: false, code: "MESSAGE_NOT_FOUND" };

    try {
      const result = await adminContactRepository.runInTransaction(async (tx) => {
        const deleted = await adminContactRepository.deleteMessage(existing.id, tx);

        await adminContactRepository.createActivityLog(
          {
            adminId,
            action: "DELETE_MESSAGE",
            entityId: existing.id,
            details: { email: existing.email, name: existing.name },
            ipAddress,
          },
          tx
        );

        return deleted;
      });

      return { ok: true, data: result };
    } catch (e) {
      console.error("[admin.contact.service] Error in deleteMessage:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to delete message" };
    }
  },

  async getNotifications(query = {}) {
    try {
      const [notifications, unreadCount] = await Promise.all([
        adminContactRepository.findNotifications(query),
        adminContactRepository.countUnreadNotifications(),
      ]);
      return { ok: true, data: { notifications, unreadCount } };
    } catch (e) {
      console.error("[admin.contact.service] Error in getNotifications:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to fetch notifications" };
    }
  },

  async markNotificationAsRead(id, { markAll = false } = {}) {
    try {
      if (markAll) {
        await adminContactRepository.markAllNotificationsAsRead();
        return { ok: true, message: "All notifications marked as read" };
      }

      if (!id || typeof id !== "string") return { ok: false, code: "INVALID_ID" };
      const updated = await adminContactRepository.markNotificationAsRead(id.trim());
      return { ok: true, data: updated };
    } catch (e) {
      console.error("[admin.contact.service] Error in markNotificationAsRead:", e.message);
      return { ok: false, code: "INTERNAL_ERROR", message: "Failed to update notification" };
    }
  },
};
