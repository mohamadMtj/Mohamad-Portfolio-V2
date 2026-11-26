"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader";
import { FormField } from "@/components/admin/ui/FormField";
import { AdminInput } from "@/components/admin/ui/AdminInput";
import { AdminTextarea } from "@/components/admin/ui/AdminTextarea";
import { AdminSelect } from "@/components/admin/ui/AdminSelect";
import { AdminSwitch } from "@/components/admin/ui/AdminSwitch";
import { AlertBanner } from "@/components/admin/ui/AlertBanner";
import { ConfirmModal } from "@/components/admin/ui/ConfirmModal";
import { Button } from "@/components/ui/Button";
import { TechnologyMultiSelect } from "./TechnologyMultiSelect";
import { ProjectCoverImageField } from "./ProjectCoverImageField";
import {
  formatProjectForEditForm,
  isFormDirty,
  validateProjectEditForm,
  buildProjectUpdatePayload,
  mapServerErrorsToForm,
} from "./projectFormUtils";

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "پیش‌نویس (DRAFT)" },
  { value: "PUBLISHED", label: "منتشر شده (PUBLISHED)" },
  { value: "ARCHIVED", label: "بایگانی شده (ARCHIVED)" },
];

/**
 * Accessible Project Edit Form Component.
 * Supports partial update semantics, independent translation preservation (Persian & English),
 * category and technology join reconciliation, dirty state tracking, and unsaved changes confirmation.
 *
 * @param {Object} props
 * @param {Object} props.initialProject
 * @param {Array<Object>} [props.initialCategories=[]]
 * @param {Array<Object>} [props.initialTechnologies=[]]
 * @param {Array<string>} [props.catalogErrors=[]]
 */
export function ProjectEditForm({
  initialProject,
  initialCategories = [],
  initialTechnologies = [],
  catalogErrors = [],
}) {
  const router = useRouter();

  // Normalize initial data once
  const initialFormattedState = useMemo(
    () => formatProjectForEditForm(initialProject),
    [initialProject]
  );

  const initialStateRef = useRef(initialFormattedState);
  const [formData, setFormData] = useState(initialFormattedState);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirtyState, setIsDirtyState] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);

  // ── Unsaved Changes Warning (Browser Tab/Window Close) ────────────────────
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirtyState && !isSubmitting) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirtyState, isSubmitting]);

  // ── Form State Mutator with Reliable Dirty Detection ─────────────────────
  const updateField = useCallback((field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      const dirty = isFormDirty(next, initialStateRef.current);
      setIsDirtyState(dirty);
      return next;
    });

    // Clear field-level inline error on edit
    setErrors((prev) => {
      if (prev[field]) {
        const next = { ...prev };
        delete next[field];
        return next;
      }
      return prev;
    });
  }, []);

  const handleCoverChange = useCallback(
    ({ featuredImageAssetId, featuredImageAsset, featuredImageUrl }) => {
      setFormData((prev) => {
        const next = {
          ...prev,
          featuredImageAssetId: featuredImageAssetId || null,
          featuredImageAsset: featuredImageAsset || null,
          featuredImageUrl: featuredImageUrl ?? "",
        };
        setIsDirtyState(isFormDirty(next, initialStateRef.current));
        return next;
      });
      setErrors((prev) => {
        if (prev.featuredImageAssetId || prev.featuredImageUrl) {
          const next = { ...prev };
          delete next.featuredImageAssetId;
          delete next.featuredImageUrl;
          return next;
        }
        return prev;
      });
    },
    []
  );

  // ── Format Category Options ──────────────────────────────────────────────
  const categoryOptions = useMemo(() => {
    const defaultOption = { value: "", label: "بدون دسته‌بندی (خالی / پاک‌کردن)" };
    const mapped = initialCategories.map((cat) => {
      const faName = cat.translations?.find((t) => t.language?.code === "fa")?.name;
      return {
        value: cat.id,
        label: faName ? `${faName} (${cat.slug})` : cat.slug,
      };
    });
    return [defaultOption, ...mapped];
  }, [initialCategories]);

  // ── Form Submit Handler ──────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError("");
    setFormSuccess("");

    // 1. Client-side Validation
    const validation = validateProjectEditForm(formData, initialStateRef.current);
    if (!validation.isValid) {
      setErrors(validation.errors);
      setFormError("لطفاً خطاهای مشخص‌شده در فرم را اصلاح نمایید.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // 2. Build Partial Request Payload
    const payload = buildProjectUpdatePayload(formData, initialStateRef.current);

    // If nothing changed at all, inform the admin
    if (Object.keys(payload).length === 0) {
      setFormError("هیچ تغییری برای ذخیره اعمال نشده است.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/admin/projects/${initialProject.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (res.status === 200 && data?.ok) {
        // Update baseline reference to new saved state
        initialStateRef.current = { ...formData };
        setIsDirtyState(false);
        setFormSuccess("تغییرات پروژه با موفقیت ذخیره شد. در حال بازگشت به مدیریت پروژه‌ها...");
        setTimeout(() => {
          router.push("/admin/projects");
        }, 1200);
      } else if (res.status === 409) {
        setErrors((prev) => ({
          ...prev,
          slug: "این نامک (slug) قبلاً برای پروژه دیگری ثبت شده است. لطفاً نامک دیگری انتخاب کنید.",
        }));
        setFormError("نامک وارد شده تکراری است.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (res.status === 400) {
        const { formError: mappedError, fieldErrors } = mapServerErrorsToForm(data);
        setErrors(fieldErrors);
        setFormError(mappedError);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (res.status === 401) {
        setFormError("نشست کاربری شما منقضی شده است. لطفاً مجدداً وارد حساب مدیریت شوید.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (res.status === 403) {
        setFormError("خطای امنیتی (CSRF): درخواست نامعتبر است یا مبدأ درخواست مطابقت ندارد.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (res.status === 404) {
        setFormError("پروژه مورد نظر در سیستم یافت نشد یا ممکن است حذف شده باشد.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (res.status === 413) {
        const { formError: mapped413 } = mapServerErrorsToForm({ status: 413, error: "PAYLOAD_TOO_LARGE" });
        setFormError(mapped413);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setFormError(data?.message || "خطایی در به‌روزرسانی پروژه رخ داد. لطفاً مجدداً تلاش نمایید.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setFormError("خطا در برقراری ارتباط با سرور. لطفاً اتصال اینترنت خود را بررسی کنید.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Cancel Navigation ────────────────────────────────────────────────────
  const handleCancel = () => {
    if (isDirtyState) {
      setShowCancelModal(true);
    } else {
      router.push("/admin/projects");
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Page Header & Breadcrumbs ──────────────────────────────────────── */}
      <AdminPageHeader
        title="ویرایش پروژه"
        description={`ویرایش اطلاعات، ترجمه‌ها و وضعیت انتشار پروژه: «${initialProject.slug}»`}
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
        actions={
          <div className="flex items-center gap-2">
            {isDirtyState && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 text-[11px] font-medium text-amber-500">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                تغییرات ذخیره‌نشده
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={handleCancel}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              form="project-edit-form"
              variant="primary"
              size="sm"
              isLoading={isSubmitting}
            >
              ذخیره تغییرات
            </Button>
          </div>
        }
      />

      {/* ── Top Alert Banners ──────────────────────────────────────────────── */}
      {catalogErrors.length > 0 && (
        <AlertBanner variant="warning" title="هشدار بارگذاری اطلاعات پایه">
          <ul className="list-disc list-inside space-y-0.5">
            {catalogErrors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </AlertBanner>
      )}

      {formError && (
        <AlertBanner
          variant="error"
          title="خطا در عملیات"
          onDismiss={() => setFormError("")}
        >
          {formError}
        </AlertBanner>
      )}

      {formSuccess && (
        <AlertBanner variant="success" title="عملیات موفق">
          {formSuccess}
        </AlertBanner>
      )}

      {/* ── Main Form ──────────────────────────────────────────────────────── */}
      <form id="project-edit-form" onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* ── Section A: General Information ───────────────────────────────── */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-5 space-y-4">
          <h2 className="text-sm font-bold text-foreground border-b border-border pb-2.5">
            اطلاعات عمومی پروژه
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Slug */}
            <FormField
              id="slug"
              label="نامک انگلیسی (Slug)"
              required
              hint="شناسه یکتا در URL (مثال: mohamad-portfolio-v2)"
              error={errors.slug}
            >
              <AdminInput
                id="slug"
                name="slug"
                value={formData.slug}
                onChange={(e) => updateField("slug", e.target.value)}
                hasError={Boolean(errors.slug)}
                dir="ltr"
                placeholder="my-portfolio-project"
                disabled={isSubmitting}
              />
            </FormField>

            {/* Category */}
            <FormField
              id="categoryId"
              label="دسته‌بندی پروژه"
              hint="گروه‌بندی اصلی پروژه (قابل تغییر یا پاک‌سازی)"
              error={errors.categoryId}
            >
              <AdminSelect
                id="categoryId"
                name="categoryId"
                value={formData.categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
                options={categoryOptions}
                hasError={Boolean(errors.categoryId)}
                disabled={isSubmitting}
              />
            </FormField>

            {/* Display Order */}
            <FormField
              id="displayOrder"
              label="ترتیب نمایش"
              hint="اولویت مرتب‌سازی در لیست (عدد کوچکتر اول نمایش داده می‌شود)"
              error={errors.displayOrder}
            >
              <AdminInput
                id="displayOrder"
                name="displayOrder"
                type="number"
                min="0"
                step="1"
                value={formData.displayOrder}
                onChange={(e) => updateField("displayOrder", e.target.value)}
                hasError={Boolean(errors.displayOrder)}
                dir="ltr"
                disabled={isSubmitting}
              />
            </FormField>

            {/* Featured Switch */}
            <div className="flex flex-col justify-center pt-2">
              <AdminSwitch
                id="isFeatured"
                checked={formData.isFeatured}
                onChange={(checked) => updateField("isFeatured", checked)}
                label="پروژه ویژه (برگزیده)"
                description="نمایش این پروژه در بخش پروژه‌های شاخص صفحه اصلی پورتفولیو"
                disabled={isSubmitting}
              />
            </div>
          </div>
        </div>

        {/* ── Section B: Persian Translation (Required) ────────────────────── */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <span>محتوا و ترجمه فارسی</span>
              <span className="rounded bg-accent/15 px-2 py-0.5 text-[10px] text-accent font-medium">
                الزامی
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <FormField
                id="faTitle"
                label="عنوان پروژه (فارسی)"
                required
                hint="حداکثر ۲۰۰ کاراکتر"
                error={errors.faTitle}
              >
                <AdminInput
                  id="faTitle"
                  name="faTitle"
                  value={formData.faTitle}
                  onChange={(e) => updateField("faTitle", e.target.value)}
                  hasError={Boolean(errors.faTitle)}
                  placeholder="عنوان فارسی پروژه..."
                  disabled={isSubmitting}
                />
              </FormField>
            </div>

            <div>
              <FormField
                id="faStatus"
                label="وضعیت انتشار (فارسی)"
                hint="وضعیت دسترسی عمومی نسخه فارسی"
              >
                <AdminSelect
                  id="faStatus"
                  name="faStatus"
                  value={formData.faStatus}
                  onChange={(e) => updateField("faStatus", e.target.value)}
                  options={STATUS_OPTIONS}
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          </div>

          <FormField
            id="faShortDescription"
            label="توضیحات کوتاه (فارسی)"
            required
            hint="معرفی مختصر پروژه در کارت‌ها و پیش‌نمایش (حداکثر ۱۰۰۰ کاراکتر)"
            error={errors.faShortDescription}
          >
            <AdminTextarea
              id="faShortDescription"
              name="faShortDescription"
              rows={3}
              value={formData.faShortDescription}
              onChange={(e) => updateField("faShortDescription", e.target.value)}
              hasError={Boolean(errors.faShortDescription)}
              placeholder="خلاصه معرفی پروژه به زبان فارسی..."
              disabled={isSubmitting}
            />
          </FormField>

          <FormField
            id="faFullContent"
            label="محتوای کامل و مستندات (فارسی)"
            hint="محتوای تفصیلی صفحه اختصاصی پروژه (اختیاری)"
          >
            <AdminTextarea
              id="faFullContent"
              name="faFullContent"
              rows={6}
              value={formData.faFullContent}
              onChange={(e) => updateField("faFullContent", e.target.value)}
              placeholder="شرح کامل دستاوردها، چالش‌ها و معماری به زبان فارسی..."
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        {/* ── Section C: English Translation (Optional & Independent) ──────── */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                محتوا و ترجمه انگلیسی (English)
              </h2>
              <p className="text-xs text-muted mt-0.5">
                وضعیت انتشار نسخه انگلیسی مستقل از نسخه فارسی است. عدم فعال‌سازی این بخش ترجمه قبلی را حذف نمی‌کند.
              </p>
            </div>
            <AdminSwitch
              id="isEnglishEnabled"
              checked={formData.isEnglishEnabled}
              onChange={(checked) => updateField("isEnglishEnabled", checked)}
              label="فعال‌سازی / ویرایش زبان انگلیسی"
              disabled={isSubmitting}
            />
          </div>

          {formData.isEnglishEnabled ? (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <FormField
                    id="enTitle"
                    label="Project Title (English)"
                    required
                    hint="Max 200 characters"
                    error={errors.enTitle}
                  >
                    <AdminInput
                      id="enTitle"
                      name="enTitle"
                      dir="ltr"
                      value={formData.enTitle}
                      onChange={(e) => updateField("enTitle", e.target.value)}
                      hasError={Boolean(errors.enTitle)}
                      placeholder="Project title in English..."
                      disabled={isSubmitting}
                    />
                  </FormField>
                </div>

                <div>
                  <FormField
                    id="enStatus"
                    label="Publication Status (English)"
                    hint="Independent English status"
                  >
                    <AdminSelect
                      id="enStatus"
                      name="enStatus"
                      dir="ltr"
                      value={formData.enStatus}
                      onChange={(e) => updateField("enStatus", e.target.value)}
                      options={STATUS_OPTIONS}
                      disabled={isSubmitting}
                    />
                  </FormField>
                </div>
              </div>

              <FormField
                id="enShortDescription"
                label="Short Description (English)"
                required
                hint="Max 1000 characters"
                error={errors.enShortDescription}
              >
                <AdminTextarea
                  id="enShortDescription"
                  name="enShortDescription"
                  dir="ltr"
                  rows={3}
                  value={formData.enShortDescription}
                  onChange={(e) => updateField("enShortDescription", e.target.value)}
                  hasError={Boolean(errors.enShortDescription)}
                  placeholder="Brief summary of the project in English..."
                  disabled={isSubmitting}
                />
              </FormField>

              <FormField
                id="enFullContent"
                label="Full Content (English)"
                hint="Detailed overview in English (optional)"
              >
                <AdminTextarea
                  id="enFullContent"
                  name="enFullContent"
                  dir="ltr"
                  rows={6}
                  value={formData.enFullContent}
                  onChange={(e) => updateField("enFullContent", e.target.value)}
                  placeholder="Comprehensive documentation, challenges, and architecture in English..."
                  disabled={isSubmitting}
                />
              </FormField>
            </div>
          ) : (
            <div className="rounded-md border border-border/60 bg-surface/50 p-3 text-xs text-muted space-y-1">
              <p>بخش ویرایش ترجمه انگلیسی در حال حاضر جمع شده است.</p>
              <p className="text-[11px] text-muted/80">
                در صورتی که پروژه قبلاً دارای ترجمه انگلیسی بوده است، محتوای آن در پایگاه داده دست‌نخورده باقی می‌ماند و حذف نخواهد شد.
              </p>
            </div>
          )}
        </div>

        {/* ── Section D: Links & Media ─────────────────────────────────────── */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-5 space-y-4">
          <h2 className="text-sm font-bold text-foreground border-b border-border pb-2.5">
            پیوندها، رسانه و زمان‌بندی
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              id="demoUrl"
              label="آدرس دمو آنلاین (Demo URL)"
              hint="پیوند مشاهده زنده پروژه (اختیاری)"
              error={errors.demoUrl}
            >
              <AdminInput
                id="demoUrl"
                name="demoUrl"
                type="url"
                dir="ltr"
                value={formData.demoUrl}
                onChange={(e) => updateField("demoUrl", e.target.value)}
                hasError={Boolean(errors.demoUrl)}
                placeholder="https://example.com"
                disabled={isSubmitting}
              />
            </FormField>

            <FormField
              id="githubUrl"
              label="آدرس مخزن کد (GitHub URL)"
              hint="پیوند گیت‌هاب یا مخزن سورس‌کد (اختیاری)"
              error={errors.githubUrl}
            >
              <AdminInput
                id="githubUrl"
                name="githubUrl"
                type="url"
                dir="ltr"
                value={formData.githubUrl}
                onChange={(e) => updateField("githubUrl", e.target.value)}
                hasError={Boolean(errors.githubUrl)}
                placeholder="https://github.com/user/project"
                disabled={isSubmitting}
              />
            </FormField>

            <div className="md:col-span-2">
              <ProjectCoverImageField
                featuredImageAssetId={formData.featuredImageAssetId}
                featuredImageAsset={formData.featuredImageAsset}
                featuredImageUrl={formData.featuredImageUrl}
                onChangeCover={handleCoverChange}
                disabled={isSubmitting}
                error={errors.featuredImageAssetId}
                urlError={errors.featuredImageUrl}
              />
            </div>

            <FormField
              id="startDate"
              label="تاریخ شروع پروژه"
              hint="اختیاری"
              error={errors.startDate}
            >
              <AdminInput
                id="startDate"
                name="startDate"
                type="date"
                dir="ltr"
                value={formData.startDate}
                onChange={(e) => updateField("startDate", e.target.value)}
                hasError={Boolean(errors.startDate)}
                disabled={isSubmitting}
              />
            </FormField>

            <FormField
              id="endDate"
              label="تاریخ اتمام پروژه"
              hint="اختیاری (باید پس از تاریخ شروع باشد)"
              error={errors.endDate}
            >
              <AdminInput
                id="endDate"
                name="endDate"
                type="date"
                dir="ltr"
                value={formData.endDate}
                onChange={(e) => updateField("endDate", e.target.value)}
                hasError={Boolean(errors.endDate)}
                disabled={isSubmitting}
              />
            </FormField>
          </div>
        </div>

        {/* ── Section E: Technologies ──────────────────────────────────────── */}
        <div className="rounded-lg border border-border bg-surface-elevated/40 p-5 space-y-4">
          <h2 className="text-sm font-bold text-foreground border-b border-border pb-2.5">
            فناوری‌ها و مهارت‌های مرتبط
          </h2>

          <FormField
            id="technologies"
            label="انتخاب فناوری‌ها"
            hint="فناوری‌های به‌کاررفته در توسعه این پروژه را انتخاب نمایید (افزودن، حذف یا پاک‌سازی)"
            error={errors.technologyIds}
          >
            <TechnologyMultiSelect
              technologies={initialTechnologies}
              selectedIds={formData.technologyIds}
              onChange={(newIds) => updateField("technologyIds", newIds)}
              disabled={isSubmitting}
            />
          </FormField>
        </div>

        {/* ── Bottom Submit Controls ───────────────────────────────────────── */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <div>
            {isDirtyState && (
              <span className="text-xs text-amber-500 font-medium">
                تغییرات ذخیره‌نشده‌ای در این فرم وجود دارد.
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={handleCancel}
            >
              انصراف
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
            >
              ذخیره تغییرات
            </Button>
          </div>
        </div>
      </form>

      {/* ── Unsaved Changes Confirmation Modal ─────────────────────────────── */}
      <ConfirmModal
        isOpen={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        onConfirm={() => {
          setShowCancelModal(false);
          setIsDirtyState(false);
          router.push("/admin/projects");
        }}
        title="خروج از صفحه ویرایش پروژه"
        description="تغییرات اعمال‌شده در فرم هنوز ذخیره نشده‌اند. آیا از خروج و صرف‌نظر از تغییرات اطمینان دارید؟"
        confirmLabel="بله، خروج بدون ذخیره"
        cancelLabel="ادامه ویرایش"
        isDanger
      />
    </div>
  );
}

export default ProjectEditForm;
