import { adminCategoriesService } from "@/modules/categories/admin.categories.service.js";
import { CategoriesListClient } from "@/components/admin/categories/CategoriesListClient.js";

export const metadata = {
  title: "دسته‌بندی‌ها و فناوری‌ها | پیشخوان مدیریت",
  description: "مدیریت دسته‌بندی‌های پروژه و کاتالوگ فناوری‌های پورتفولیو",
};

export default async function AdminCategoriesPage() {
  const [categoriesResult, technologiesResult] = await Promise.all([
    adminCategoriesService.getCategories(),
    adminCategoriesService.getTechnologies(),
  ]);

  const categories = categoriesResult.ok ? categoriesResult.data : [];
  const technologies = technologiesResult.ok ? technologiesResult.data : [];

  return (
    <CategoriesListClient
      initialCategories={categories}
      initialTechnologies={technologies}
    />
  );
}
