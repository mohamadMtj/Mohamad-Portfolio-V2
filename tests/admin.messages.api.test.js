import test from "node:test";
import assert from "node:assert/strict";
import { adminContactService } from "../src/modules/contact/admin.contact.service.js";
import { adminContactRepository } from "../src/modules/contact/admin.contact.repository.js";

test("admin.contact.service - Message Status Update: validates supported statuses", async () => {
  const origFind = adminContactRepository.findMessageById;
  adminContactRepository.findMessageById = async (id) => (id === "msg_1" ? { id: "msg_1", status: "UNREAD" } : null);

  try {
    // 1. Invalid status value
    const r1 = await adminContactService.updateMessageStatus("msg_1", { status: "INVALID_STATUS" }, { adminId: "admin_1" });
    assert.equal(r1.ok, false);
    assert.equal(r1.code, "VALIDATION_ERROR");

    // 2. Message not found
    const r2 = await adminContactService.updateMessageStatus("non_existent", { status: "READ" }, { adminId: "admin_1" });
    assert.equal(r2.ok, false);
    assert.equal(r2.code, "MESSAGE_NOT_FOUND");
  } finally {
    adminContactRepository.findMessageById = origFind;
  }
});

test("admin.contact.service - Message Deletion: requires admin authentication", async () => {
  const res = await adminContactService.deleteMessage("msg_1", {});
  assert.equal(res.ok, false);
  assert.equal(res.code, "UNAUTHORIZED");
});

test("admin.contact.service - Notifications: retrieve and mark read", async () => {
  const origFindNotif = adminContactRepository.findNotifications;
  const origCountNotif = adminContactRepository.countUnreadNotifications;
  const origMarkAll = adminContactRepository.markAllNotificationsAsRead;

  adminContactRepository.findNotifications = async () => [
    { id: "notif_1", title: "پیام جدید", isRead: false },
  ];
  adminContactRepository.countUnreadNotifications = async () => 1;
  adminContactRepository.markAllNotificationsAsRead = async () => ({ count: 1 });

  try {
    const listRes = await adminContactService.getNotifications();
    assert.equal(listRes.ok, true);
    assert.equal(listRes.data?.unreadCount, 1);
    assert.equal(listRes.data?.notifications?.length, 1);

    const markRes = await adminContactService.markNotificationAsRead(null, { markAll: true });
    assert.equal(markRes.ok, true);
  } finally {
    adminContactRepository.findNotifications = origFindNotif;
    adminContactRepository.countUnreadNotifications = origCountNotif;
    adminContactRepository.markAllNotificationsAsRead = origMarkAll;
  }
});
