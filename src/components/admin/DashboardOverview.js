import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export function DashboardOverview({ stats, recentMessages }) {
  const statCards = [
    {
      title: "پیام‌های تماس",
      primary: stats.messagesCount,
      primaryLabel: "کل پیام‌ها",
      secondary: `${stats.unreadMessagesCount} خوانده‌نشده`,
      highlight: stats.unreadMessagesCount > 0,
    },
    {
      title: "پروژه‌ها",
      primary: stats.projectsCount,
      primaryLabel: "کل پروژه‌ها",
      secondary: `${stats.featuredProjectsCount} پروژه ویژه`,
      highlight: false,
    },
    {
      title: "مهارت‌ها",
      primary: stats.skillsCount,
      primaryLabel: "کل مهارت‌ها",
      secondary: `${stats.skillCategoriesCount} دسته‌بندی`,
      highlight: false,
    },
    {
      title: "زبان‌های سیستم",
      primary: stats.languagesCount,
      primaryLabel: "زبان‌های فعال",
      secondary: stats.defaultLanguage ? `پیش‌فرض: ${stats.defaultLanguage}` : "نامشخص",
      highlight: false,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Card key={card.title} hover={false} className="p-5 border border-border bg-surface-elevated/70">
            <span className="text-xs text-muted font-medium">{card.title}</span>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-bold text-foreground">{card.primary}</span>
              <span className="text-xs text-muted">{card.primaryLabel}</span>
            </div>
            <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-between">
              <span className="text-xs text-muted">{card.secondary}</span>
              {card.highlight && (
                <Badge variant="accent" className="text-[10px] px-1.5 py-0.5">
                  جدید
                </Badge>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Recent Contact Messages Section */}
      <div id="messages" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">آخرین پیام‌های دریافتی</h2>
          <span className="text-xs text-muted">بر اساس زمان ارسال</span>
        </div>

        {recentMessages.length === 0 ? (
          <Card hover={false} className="p-8 text-center border border-border bg-surface-elevated/40">
            <p className="text-xs text-muted">هنوز پیامی در سامانه ثبت نشده است.</p>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface-elevated/60">
            <table className="w-full text-right text-xs">
              <thead className="border-b border-border bg-surface/50 text-muted">
                <tr>
                  <th className="py-3 px-4 font-medium">فرستنده</th>
                  <th className="py-3 px-4 font-medium">موضوع</th>
                  <th className="py-3 px-4 font-medium">وضعیت</th>
                  <th className="py-3 px-4 font-medium">تاریخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {recentMessages.map((msg) => (
                  <tr key={msg.id} className="hover:bg-surface/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-medium text-foreground">{msg.name}</div>
                      <div className="text-[11px] text-muted">{msg.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-foreground max-w-xs truncate">{msg.subject || "(بدون موضوع)"}</div>
                      <div className="text-[11px] text-muted max-w-xs truncate">{msg.message}</div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={msg.status === "UNREAD" ? "accent" : "outline"}
                        className="text-[10px] px-2 py-0.5"
                      >
                        {msg.status === "UNREAD" ? "خوانده‌نشده" : msg.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-muted text-[11px]" dir="ltr">
                      {new Date(msg.createdAt).toLocaleDateString("fa-IR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
