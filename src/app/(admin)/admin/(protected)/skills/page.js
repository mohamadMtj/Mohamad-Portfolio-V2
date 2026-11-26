import { adminSkillsService } from "@/modules/skills/admin.skills.service.js";
import { adminCategoriesService } from "@/modules/categories/admin.categories.service.js";
import { SkillsListClient } from "@/components/admin/skills/SkillsListClient.js";

export const metadata = {
  title: "مدیریت مهارت‌ها | پیشخوان مدیریت",
  description: "مدیریت مهارت‌های تخصصی، دسته‌بندی‌ها و سطوح تسلط",
};

export default async function AdminSkillsPage() {
  const [categoriesResult, skillsResult, technologiesResult] = await Promise.all([
    adminSkillsService.getSkillCategories(),
    adminSkillsService.getSkills(),
    adminCategoriesService.getTechnologies(),
  ]);

  const categories = categoriesResult.ok ? categoriesResult.data : [];
  const skills = skillsResult.ok ? skillsResult.data : [];
  const technologies = technologiesResult.ok ? technologiesResult.data : [];

  return (
    <SkillsListClient
      initialCategories={categories}
      initialSkills={skills}
      technologies={technologies}
    />
  );
}
