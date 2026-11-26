import { adminProjectsService } from "@/modules/projects/admin.projects.service";
import { ProjectCreateForm } from "@/components/admin/projects/ProjectCreateForm";

export const metadata = {
  title: "افزودن پروژه جدید | پیشخوان مدیریت",
  description: "ایجاد و ثبت پروژه جدید در پورتفولیو به همراه تنظیمات چندزبانه و مشخصات فنی",
};

/**
 * Server Component page for /admin/projects/new.
 * Protected by src/app/(admin)/admin/(protected)/layout.js.
 * Queries category and technology catalog data via the service layer
 * and hydrates the client creation form.
 */
export default async function AdminProjectNewPage() {
  const [categoriesResult, technologiesResult] = await Promise.all([
    adminProjectsService.getCategories(),
    adminProjectsService.getTechnologies(),
  ]);

  const categories = categoriesResult.ok ? categoriesResult.data : [];
  const technologies = technologiesResult.ok ? technologiesResult.data : [];

  const catalogErrors = [];
  if (!categoriesResult.ok) {
    catalogErrors.push("خطا در بارگذاری فهرست دسته‌بندی‌ها از سرویس پایه.");
  }
  if (!technologiesResult.ok) {
    catalogErrors.push("خطا در بارگذاری فهرست فناوری‌ها از سرویس پایه.");
  }

  return (
    <ProjectCreateForm
      initialCategories={categories}
      initialTechnologies={technologies}
      catalogErrors={catalogErrors}
    />
  );
}
