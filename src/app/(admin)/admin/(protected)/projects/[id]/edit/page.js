import { notFound } from "next/navigation";
import Link from "next/link";
import { adminProjectsService } from "@/modules/projects/admin.projects.service";
import { ProjectEditForm } from "@/components/admin/projects/ProjectEditForm";
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ویرایش پروژه | پنل مدیریت",
  description: "ویرایش مشخصات فنی، محتوا و ترجمه‌های پروژه در پنل مدیریت پورتفولیو",
};

/**
 * Server Component page for editing an existing portfolio project.
 * Fetches project details, category list, and technology catalog concurrently.
 *
 * @param {Object} props
 * @param {Promise<{id: string}>} props.params
 */
export default async function ProjectEditPage({ params }) {
  const resolvedParams = await params;
  const id = resolvedParams?.id ? String(resolvedParams.id).trim() : "";

  if (!id) {
    notFound();
  }

  // 1. Concurrently fetch project data and catalogs via service layer
  const [projectResult, categoriesResult, technologiesResult] = await Promise.all([
    adminProjectsService.getProjectById(id),
    adminProjectsService.getCategories(),
    adminProjectsService.getTechnologies(),
  ]);

  // 2. Handle Project lookup results
  if (!projectResult.ok) {
    if (projectResult.code === "PROJECT_NOT_FOUND" || projectResult.code === "INVALID_ID") {
      notFound();
    }

    // Database or internal server failure: display error banner without false 404
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title="خطا در دریافت اطلاعات پروژه"
          description="امکان دریافت اطلاعات پروژه از پایگاه داده وجود ندارد."
          breadcrumbs={
            <Link
              href="/admin/projects"
              className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-foreground transition-colors"
            >
              <svg className="w-3.5 h-3.5 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>بازگشت به مدیریت پروژه‌ها</span>
            </Link>
          }
        />
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-rose-200">
          <p className="font-semibold text-sm">خطای سرور در بازیابی پروژه</p>
          <p className="text-xs mt-1 text-rose-300">
            {projectResult.message || "خطایی در برقراری ارتباط با پایگاه داده رخ داده است. لطفاً مجدداً تلاش نمایید."}
          </p>
        </div>
      </div>
    );
  }

  // 3. Catalog errors handling
  const catalogErrors = [];
  if (!categoriesResult.ok) {
    catalogErrors.push("امکان دریافت فهرست دسته‌بندی‌ها از سرور وجود نداشت.");
  }
  if (!technologiesResult.ok) {
    catalogErrors.push("امکان دریافت فهرست فناوری‌ها از سرور وجود نداشت.");
  }

  // 4. Ensure pure serializable plain objects for Client Component
  const serializableProject = JSON.parse(JSON.stringify(projectResult.data));
  const serializableCategories = JSON.parse(JSON.stringify(categoriesResult.data || []));
  const serializableTechnologies = JSON.parse(JSON.stringify(technologiesResult.data || []));

  return (
    <ProjectEditForm
      initialProject={serializableProject}
      initialCategories={serializableCategories}
      initialTechnologies={serializableTechnologies}
      catalogErrors={catalogErrors}
    />
  );
}
