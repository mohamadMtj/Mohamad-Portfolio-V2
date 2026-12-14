/**
 * Admin Navigation Configuration (Pure JS).
 * Decouples navigation structure from rendering, enabling clean testing
 * and shared usage across desktop sidebar and mobile navigation.
 */

export const ADMIN_NAV_ITEMS = [
  {
    id: "dashboard",
    label: "پیشخوان",
    href: "/admin",
    available: true,
    icon: "dashboard",
  },
  {
    id: "projects",
    label: "پروژه‌ها",
    href: "/admin/projects",
    available: true,
    icon: "projects",
  },
  {
    id: "categories",
    label: "دسته‌بندی و فناوری",
    href: "/admin/categories",
    available: true,
    icon: "categories",
  },
  {
    id: "skills",
    label: "مهارت‌ها",
    href: "/admin/skills",
    available: true,
    icon: "skills",
  },
  {
    id: "experience",
    label: "سوابق و تجربیات",
    href: "/admin/experience",
    available: true,
    icon: "experience",
  },
  {
    id: "messages",
    label: "پیام‌های دریافتی",
    href: "/admin/messages",
    available: true,
    icon: "messages",
  },
  {
    id: "media",
    label: "کتابخانه رسانه",
    href: "/admin/media",
    available: true,
    icon: "media",
  },
  {
    id: "profile",
    label: "پروفایل و هویت",
    href: "/admin/profile",
    available: true,
    icon: "profile",
  },
  {
    id: "hero-titles",
    label: "تیترهای شغلی Hero",
    href: "/admin/hero-titles",
    available: true,
    icon: "heroTitles",
  },
];
