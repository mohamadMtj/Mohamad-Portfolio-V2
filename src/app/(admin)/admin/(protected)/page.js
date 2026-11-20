import { prisma } from "@/lib/prisma";
import { DashboardOverview } from "@/components/admin/DashboardOverview";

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
      <div className="border-b border-border pb-5">
        <h1 className="text-xl font-bold text-foreground">پیشخوان مدیریت</h1>
        <p className="mt-1 text-xs text-muted">
          خلاصه وضعیت پایگاه‌داده و پیام‌های دریافتی سامانه
        </p>
      </div>

      <DashboardOverview stats={stats} recentMessages={recentMessages} />
    </div>
  );
}
