"use client";

import { useState, useEffect, useCallback } from "react";
import {
  AdminPageHeader,
  AdminTable,
  AdminTableHeader,
  AdminTableHead,
  AdminTableBody,
  AdminTableRow,
  AdminTableCell,
  AdminTableEmpty,
  AdminInput,
  AlertBanner,
  ConfirmModal,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Reusable utility to sanitize slug strings according to backend constraints:
 * - lowercase
 * - trim whitespace
 * - replace whitespace and underscores with hyphens
 * - remove characters outside a-z, 0-9, and hyphen
 * - collapse consecutive hyphens
 * - remove leading and trailing hyphens
 *
 * @param {string} input
 * @returns {string}
 */
export function sanitizeSlug(input) {
  if (typeof input !== "string") return "";
  return input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const VALIDATION_ERROR_MESSAGES = {
  SLUG_REQUIRED: "نامک (Slug) الزامی است.",
  SLUG_INVALID_FORMAT: "فرمت نامک نامعتبر است (فقط حروف کوچک انگلیسی، ارقام و خط تیره مجاز است).",
  SLUG_ALREADY_EXISTS: "این نامک قبلاً ثبت شده است و تکراری است.",
  PERSIAN_NAME_REQUIRED: "عنوان فارسی الزامی است.",
  DISPLAY_ORDER_INVALID: "ترتیب نمایش باید عددی بین ۰ تا ۹۹۹۹ باشد.",
  NAME_OUT_OF_BOUNDS: "طول عنوان باید بین ۱ تا ۱۰۰ کاراکتر باشد.",
  NAME_REQUIRED: "نام فناوری الزامی است.",
  NAME_ALREADY_EXISTS: "این نام قبلاً ثبت شده است و تکراری است.",
};

/**
 * Maps API validation errors and field errors into localized Persian feedback.
 *
 * @param {object} data
 * @param {string} fallbackMessage
 * @returns {string}
 */
export function mapCategoryApiError(data, fallbackMessage = "خطا در ذخیره‌سازی دسته‌بندی") {
  if (!data) return fallbackMessage;

  // 1. Priority: check fieldErrors object
  if (data.fieldErrors && typeof data.fieldErrors === "object") {
    for (const key of Object.keys(data.fieldErrors)) {
      const code = data.fieldErrors[key];
      if (typeof code === "string" && VALIDATION_ERROR_MESSAGES[code]) {
        return VALIDATION_ERROR_MESSAGES[code];
      }
    }
    const firstVal = Object.values(data.fieldErrors)[0];
    if (typeof firstVal === "string" && firstVal) {
      return firstVal;
    }
  }

  // 2. Check top-level error code
  if (data.error && typeof data.error === "string" && VALIDATION_ERROR_MESSAGES[data.error]) {
    return VALIDATION_ERROR_MESSAGES[data.error];
  }

  // 3. Fallback to data.message if not the generic "Validation failed"
  if (data.message && typeof data.message === "string" && data.message !== "Validation failed") {
    return data.message;
  }

  return fallbackMessage;
}

export function CategoriesListClient({ initialCategories = [], initialTechnologies = [] }) {
  const [activeTab, setActiveTab] = useState("categories"); // "categories" | "technologies"

  const [categories, setCategories] = useState(initialCategories);
  const [technologies, setTechnologies] = useState(initialTechnologies);
  const [isLoading, setIsLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [searchQuery, setSearchQuery] = useState("");

  // Modals & Actions
  const [categoryModal, setCategoryModal] = useState({ isOpen: false, item: null });
  const [techModal, setTechModal] = useState({ isOpen: false, item: null });

  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    item: null,
    type: null, // "category" | "technology"
    isSubmitting: false,
  });

  // Auto-dismiss success message
  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const fetchCategories = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/admin/categories");
      const json = await res.json();
      if (json.ok) setCategories(json.data || []);
    } catch {
      setErrorMessage("خطا در بارگذاری فهرست دسته‌بندی‌ها");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchTechnologies = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/admin/technologies");
      const json = await res.json();
      if (json.ok) setTechnologies(json.data || []);
    } catch {
      setErrorMessage("خطا در بارگذاری فهرست فناوری‌ها");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleDeleteConfirm = async () => {
    const { item, type } = deleteModal;
    if (!item || !type) return;

    setDeleteModal((prev) => ({ ...prev, isSubmitting: true }));
    setErrorMessage("");

    const endpoint = type === "category" ? `/api/admin/categories/${item.id}` : `/api/admin/technologies/${item.id}`;

    try {
      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const result = await res.json();

      if (!res.ok) {
        setErrorMessage(result.message || "خطا در حذف آیتم");
        setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false });
        return;
      }

      setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false });
      setSuccessMessage(type === "category" ? "دسته‌بندی با موفقیت حذف شد." : "فناوری با موفقیت حذف شد.");

      if (type === "category") fetchCategories();
      else fetchTechnologies();
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
      setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false });
    }
  };

  const filteredCategories = categories.filter((c) => {
    const faName = c.translations?.find((t) => t.language?.code === "fa")?.name || "";
    const enName = c.translations?.find((t) => t.language?.code === "en")?.name || "";
    const q = searchQuery.toLowerCase().trim();
    return !q || c.slug.toLowerCase().includes(q) || faName.toLowerCase().includes(q) || enName.toLowerCase().includes(q);
  });

  const filteredTechnologies = technologies.filter((t) => {
    const q = searchQuery.toLowerCase().trim();
    return !q || t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q) || (t.category && t.category.toLowerCase().includes(q));
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="دسته‌بندی‌ها و فناوری‌ها"
        description="مدیریت دسته‌بندی‌های پروژه و کاتالوگ فناوری‌ها و مهارت‌های سیستم"
        actions={
          activeTab === "categories" ? (
            <Button
              size="sm"
              onClick={() => setCategoryModal({ isOpen: true, item: null })}
            >
              دسته‌بندی جدید +
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => setTechModal({ isOpen: true, item: null })}
            >
              فناوری جدید +
            </Button>
          )
        }
      />

      {/* Alerts */}
      {errorMessage && (
        <AlertBanner variant="error" title="خطا" onDismiss={() => setErrorMessage("")}>
          {errorMessage}
        </AlertBanner>
      )}

      {successMessage && (
        <AlertBanner variant="success" title="عملیات موفق" onDismiss={() => setSuccessMessage("")}>
          {successMessage}
        </AlertBanner>
      )}

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "categories" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setActiveTab("categories");
              setSearchQuery("");
            }}
          >
            دسته‌بندی‌های پروژه ({categories.length})
          </Button>
          <Button
            variant={activeTab === "technologies" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setActiveTab("technologies");
              setSearchQuery("");
            }}
          >
            کاتالوگ فناوری‌ها ({technologies.length})
          </Button>
        </div>

        <div className="w-full sm:w-64">
          <AdminInput
            placeholder="جستجو در نام یا نامک..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Content */}
      {activeTab === "categories" ? (
        <AdminTable>
          <AdminTableHeader>
            <tr>
              <AdminTableHead>عنوان (فارسی / انگلیسی)</AdminTableHead>
              <AdminTableHead>نامک (Slug)</AdminTableHead>
              <AdminTableHead className="text-center">پروژه‌های مرتبط</AdminTableHead>
              <AdminTableHead className="text-center">ترتیب نمایش</AdminTableHead>
              <AdminTableHead className="text-center">عملیات</AdminTableHead>
            </tr>
          </AdminTableHeader>
          <AdminTableBody>
            {filteredCategories.length === 0 ? (
              <AdminTableEmpty colSpan={5} message="هیچ دسته‌بندی‌ای یافت نشد." />
            ) : (
              filteredCategories.map((c) => {
                const fa = c.translations?.find((t) => t.language?.code === "fa");
                const en = c.translations?.find((t) => t.language?.code === "en");
                const projectsCount = c._count?.projects || 0;

                return (
                  <AdminTableRow key={c.id}>
                    <AdminTableCell>
                      <div className="font-semibold text-xs text-foreground">
                        {fa?.name || "—"}
                      </div>
                      {en?.name && (
                        <div className="text-[11px] text-muted">{en.name}</div>
                      )}
                    </AdminTableCell>
                    <AdminTableCell dir="ltr" className="font-mono text-xs text-muted">
                      {c.slug}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <Badge variant="outline" className="text-[10px]">
                        {projectsCount} پروژه
                      </Badge>
                    </AdminTableCell>
                    <AdminTableCell className="text-center font-mono text-xs">
                      {c.displayOrder}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCategoryModal({ isOpen: true, item: c })}
                          className="h-7 px-2 text-xs"
                        >
                          ویرایش
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() =>
                            setDeleteModal({
                              isOpen: true,
                              item: c,
                              type: "category",
                              isSubmitting: false,
                            })
                          }
                          className="h-7 px-2 text-xs"
                        >
                          حذف
                        </Button>
                      </div>
                    </AdminTableCell>
                  </AdminTableRow>
                );
              })
            )}
          </AdminTableBody>
        </AdminTable>
      ) : (
        <AdminTable>
          <AdminTableHeader>
            <tr>
              <AdminTableHead>فناوری</AdminTableHead>
              <AdminTableHead>نامک (Slug)</AdminTableHead>
              <AdminTableHead>دسته‌بندی فنی</AdminTableHead>
              <AdminTableHead className="text-center">استفاده (پروژه / مهارت)</AdminTableHead>
              <AdminTableHead className="text-center">عملیات</AdminTableHead>
            </tr>
          </AdminTableHeader>
          <AdminTableBody>
            {filteredTechnologies.length === 0 ? (
              <AdminTableEmpty colSpan={5} message="هیچ فناوری‌ای یافت نشد." />
            ) : (
              filteredTechnologies.map((t) => {
                const projectsCount = t._count?.projectTechnologies || 0;
                const skillsCount = t._count?.skills || 0;

                return (
                  <AdminTableRow key={t.id}>
                    <AdminTableCell>
                      <div className="flex items-center gap-2">
                        {t.icon && <span className="text-base">{t.icon}</span>}
                        <span className="font-semibold text-xs text-foreground">{t.name}</span>
                      </div>
                    </AdminTableCell>
                    <AdminTableCell dir="ltr" className="font-mono text-xs text-muted">
                      {t.slug}
                    </AdminTableCell>
                    <AdminTableCell>
                      <span className="text-xs text-muted">{t.category || "—"}</span>
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <div className="inline-flex items-center gap-1 text-[11px] font-mono">
                        <Badge variant="outline">{projectsCount} پروژه</Badge>
                        <Badge variant="outline">{skillsCount} مهارت</Badge>
                      </div>
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setTechModal({ isOpen: true, item: t })}
                          className="h-7 px-2 text-xs"
                        >
                          ویرایش
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() =>
                            setDeleteModal({
                              isOpen: true,
                              item: t,
                              type: "technology",
                              isSubmitting: false,
                            })
                          }
                          className="h-7 px-2 text-xs"
                        >
                          حذف
                        </Button>
                      </div>
                    </AdminTableCell>
                  </AdminTableRow>
                );
              })
            )}
          </AdminTableBody>
        </AdminTable>
      )}

      {/* Category Modal (Create / Edit) */}
      {categoryModal.isOpen && (
        <CategoryFormModal
          category={categoryModal.item}
          onClose={() => setCategoryModal({ isOpen: false, item: null })}
          onSuccess={() => {
            setCategoryModal({ isOpen: false, item: null });
            setSuccessMessage(categoryModal.item ? "دسته‌بندی به‌روزرسانی شد." : "دسته‌بندی با موفقیت ایجاد شد.");
            fetchCategories();
          }}
        />
      )}

      {/* Technology Modal (Create / Edit) */}
      {techModal.isOpen && (
        <TechnologyFormModal
          technology={techModal.item}
          onClose={() => setTechModal({ isOpen: false, item: null })}
          onSuccess={() => {
            setTechModal({ isOpen: false, item: null });
            setSuccessMessage(techModal.item ? "فناوری به‌روزرسانی شد." : "فناوری با موفقیت ایجاد شد.");
            fetchTechnologies();
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false })}
        onConfirm={handleDeleteConfirm}
        title={deleteModal.type === "category" ? "حذف دسته‌بندی پروژه" : "حذف فناوری"}
        confirmLabel={deleteModal.isSubmitting ? "در حال حذف..." : "تأیید حذف"}
        isDanger={true}
        isLoading={deleteModal.isSubmitting}
        description={
          deleteModal.item ? (
            <div className="space-y-2 text-xs text-muted">
              <p>
                آیا از حذف {deleteModal.type === "category" ? "دسته‌بندی" : "فناوری"}{" "}
                <strong className="text-foreground">
                  «{deleteModal.item.name || deleteModal.item.slug}»
                </strong>{" "}
                اطمینان دارید؟
              </p>
              <p className="text-red-400 font-medium">
                در صورت استفاده در پروژه‌ها یا مهارت‌ها، سیستم مانع از حذف خواهد شد تا یکپارچگی داده‌ها حفظ شود.
              </p>
            </div>
          ) : null
        }
      />
    </div>
  );
}

function CategoryFormModal({ category, onClose, onSuccess }) {
  const isEditing = Boolean(category);
  const faTrans = category?.translations?.find((t) => t.language?.code === "fa");
  const enTrans = category?.translations?.find((t) => t.language?.code === "en");

  const [slug, setSlug] = useState(category?.slug || "");
  const [faName, setFaName] = useState(faTrans?.name || "");
  const [enName, setEnName] = useState(enTrans?.name || "");
  const [displayOrder, setDisplayOrder] = useState(category?.displayOrder ?? 0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!faName.trim()) {
      setError("عنوان فارسی الزامی است.");
      return;
    }
    if (faName.trim().length > 100) {
      setError("طول عنوان فارسی نباید بیشتر از ۱۰۰ کاراکتر باشد.");
      return;
    }
    if (enName.trim() && enName.trim().length > 100) {
      setError("طول عنوان انگلیسی نباید بیشتر از ۱۰۰ کاراکتر باشد.");
      return;
    }

    const sanitizedSlug = sanitizeSlug(slug);
    if (!sanitizedSlug) {
      setError("نامک (Slug) الزامی است و باید شامل حروف انگلیسی باشد.");
      return;
    }
    if (sanitizedSlug.length < 2 || sanitizedSlug.length > 50 || !SLUG_REGEX.test(sanitizedSlug)) {
      setError("فرمت نامک نامعتبر است (فقط حروف کوچک انگلیسی، ارقام و خط تیره مجاز است و باید بین ۲ تا ۵۰ کاراکتر باشد).");
      return;
    }

    const parsedDisplayOrder =
      displayOrder !== "" && displayOrder !== null && displayOrder !== undefined
        ? parseInt(displayOrder, 10)
        : 0;

    if (isNaN(parsedDisplayOrder) || parsedDisplayOrder < 0 || parsedDisplayOrder > 9999) {
      setError("ترتیب نمایش باید عددی بین ۰ تا ۹۹۹۹ باشد.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      slug: sanitizedSlug,
      displayOrder: parsedDisplayOrder,
      translations: [
        { languageCode: "fa", name: faName.trim(), status: "PUBLISHED" },
        ...(enName.trim() ? [{ languageCode: "en", name: enName.trim(), status: "PUBLISHED" }] : []),
      ],
    };

    const endpoint = isEditing ? `/api/admin/categories/${category.id}` : "/api/admin/categories";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(mapCategoryApiError(data, "خطا در ذخیره‌سازی دسته‌بندی"));
        setIsSubmitting(false);
        return;
      }
      onSuccess();
    } catch {
      setError("خطا در برقراری ارتباط با سرور");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface-elevated p-6 shadow-2xl">
        <h2 className="text-base font-bold text-foreground mb-4">
          {isEditing ? "ویرایش دسته‌بندی" : "ایجاد دسته‌بندی جدید"}
        </h2>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1 text-muted">عنوان فارسی *</label>
            <AdminInput
              value={faName}
              onChange={(e) => setFaName(e.target.value)}
              placeholder="مثال: توسعه وب"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">عنوان انگلیسی (اختیاری)</label>
            <AdminInput
              value={enName}
              onChange={(e) => setEnName(e.target.value)}
              placeholder="e.g. Web Development"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">نامک انگلیسی (Slug) *</label>
            <AdminInput
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              onBlur={() => {
                if (slug.trim()) {
                  setSlug(sanitizeSlug(slug));
                }
              }}
              placeholder="web-development"
              dir="ltr"
              required
            />
            <p className="mt-1 text-[11px] text-muted">
              حروف کوچک انگلیسی، ارقام و خط تیره (-) بین ۲ تا ۵۰ کاراکتر.
            </p>
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">ترتیب نمایش</label>
            <AdminInput
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              min="0"
              dir="ltr"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              انصراف
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              {isEditing ? "ذخیره تغییرات" : "ایجاد"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TechnologyFormModal({ technology, onClose, onSuccess }) {
  const isEditing = Boolean(technology);

  const [name, setName] = useState(technology?.name || "");
  const [slug, setSlug] = useState(technology?.slug || "");
  const [icon, setIcon] = useState(technology?.icon || "");
  const [category, setCategory] = useState(technology?.category || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("نام فناوری الزامی است.");
      return;
    }
    if (name.trim().length > 100) {
      setError("طول نام فناوری نباید بیشتر از ۱۰۰ کاراکتر باشد.");
      return;
    }

    const sanitizedSlug = sanitizeSlug(slug);
    if (!sanitizedSlug) {
      setError("نامک (Slug) الزامی است و باید شامل حروف انگلیسی باشد.");
      return;
    }
    if (sanitizedSlug.length < 1 || sanitizedSlug.length > 50 || !SLUG_REGEX.test(sanitizedSlug)) {
      setError("فرمت نامک نامعتبر است (فقط حروف کوچک انگلیسی، ارقام و خط تیره مجاز است و باید بین ۱ تا ۵۰ کاراکتر باشد).");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      name: name.trim(),
      slug: sanitizedSlug,
      icon: icon.trim() || null,
      category: category.trim() || null,
    };

    const endpoint = isEditing ? `/api/admin/technologies/${technology.id}` : "/api/admin/technologies";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(mapCategoryApiError(data, "خطا در ذخیره‌سازی فناوری"));
        setIsSubmitting(false);
        return;
      }
      onSuccess();
    } catch {
      setError("خطا در برقراری ارتباط با سرور");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface-elevated p-6 shadow-2xl">
        <h2 className="text-base font-bold text-foreground mb-4">
          {isEditing ? "ویرایش فناوری" : "ایجاد فناوری جدید"}
        </h2>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1 text-muted">نام فناوری *</label>
            <AdminInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: Next.js"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">نامک انگلیسی (Slug) *</label>
            <AdminInput
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              onBlur={() => {
                if (slug.trim()) {
                  setSlug(sanitizeSlug(slug));
                }
              }}
              placeholder="nextjs"
              dir="ltr"
              required
            />
            <p className="mt-1 text-[11px] text-muted">
              حروف کوچک انگلیسی، ارقام و خط تیره (-).
            </p>
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">آیکون یا ایموجی (اختیاری)</label>
            <AdminInput
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              placeholder="⚡ یا نام کلاس آیکون"
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">دسته‌بندی فنی (اختیاری)</label>
            <AdminInput
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="مثال: Frontend / Backend / DevOps"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              انصراف
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              {isEditing ? "ذخیره تغییرات" : "ایجاد"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
