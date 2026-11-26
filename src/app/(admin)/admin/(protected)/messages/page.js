import { adminContactService } from "@/modules/contact/admin.contact.service.js";
import { MessagesListClient } from "@/components/admin/messages/MessagesListClient.js";

export const metadata = {
  title: "پیام‌های دریافتی | پیشخوان مدیریت",
  description: "مدیریت پیام‌های تماس کاربران و اعلان‌های سیستم",
};

export default async function AdminMessagesPage() {
  const [messagesResult, notificationsResult] = await Promise.all([
    adminContactService.getMessages({ page: 1, limit: 20 }),
    adminContactService.getNotifications({ limit: 30 }),
  ]);

  const messagesData = messagesResult.ok ? messagesResult.data : { messages: [], total: 0, totalPages: 1, page: 1 };
  const notificationsData = notificationsResult.ok ? notificationsResult.data : { notifications: [], unreadCount: 0 };

  return (
    <MessagesListClient
      initialData={messagesData}
      initialNotifications={notificationsData}
    />
  );
}
