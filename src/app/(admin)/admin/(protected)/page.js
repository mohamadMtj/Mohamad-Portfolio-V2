import { prisma } from "@/lib/prisma";
import { DashboardOverview } from "@/components/admin/DashboardOverview";
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader";

export const metadata = {
  title: "پیشخوان مدیریت | Mohamad_MTJ",
  description: "آمار و اطلاعات سامانه مدیریت پورتفولیو",
};

export default async function ProtectedAdminDashboardPage() {
  const [
    messagesCount,
    unreadMessagesCount,
    projectsCount,
    featuredProjectsCount,
    skillsCount,
    skillCategoriesCount,
    languagesCount,
    defaultLanguageRecord,
    recentMessages,
  ] = await Promise.all([
    prisma.contactMessage.count(),
    prisma.contactMessage.count({ where: { status: "UNREAD" } }),
    prisma.project.count(),
    prisma.project.count({ where: { isFeatured: true } }),
    prisma.skill.count(),
    prisma.skillCategory.count(),
    prisma.language.count({ where: { isEnabled: true } }),
    prisma.language.findFirst({ where: { isDefault: true } }),
    prisma.contactMessage.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        subject: true,
        message: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  const stats = {
    messagesCount,
    unreadMessagesCount,
    projectsCount,
    featuredProjectsCount,
    skillsCount,
    skillCategoriesCount,
    languagesCount,
    defaultLanguage: defaultLanguageRecord ? defaultLanguageRecord.name : null,
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="پیشخوان مدیریت"
        description="خلاصه وضعیت پایگاه‌داده و پیام‌های دریافتی سامانه"
      />

      <DashboardOverview stats={stats} recentMessages={recentMessages} />
    </div>
  );
}
