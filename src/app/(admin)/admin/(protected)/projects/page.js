import { adminProjectsService } from "@/modules/projects/admin.projects.service";
import { ProjectsListClient } from "@/components/admin/projects/ProjectsListClient";

export const metadata = {
  title: "مدیریت پروژه‌ها | پیشخوان مدیریت",
  description: "مدیریت، فیلتر و مشاهده پروژه‌های ثبت‌شده در سیستم پورتفولیو",
};

/**
 * Server Component page for /admin/projects.
 * Automatically protected by src/app/(admin)/admin/(protected)/layout.js.
 * Queries category data through the service/repository layer and renders the client list.
 */
export default async function AdminProjectsPage() {
  const categoriesResult = await adminProjectsService.getCategories();
  const categories = categoriesResult.ok ? categoriesResult.data : [];

  return <ProjectsListClient categories={categories} />;
}
