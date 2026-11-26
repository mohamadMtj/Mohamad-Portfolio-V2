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
  AdminSelect,
  AlertBanner,
  ConfirmModal,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function SkillsListClient({
  initialCategories = [],
  initialSkills = [],
  technologies = [],
}) {
  const [activeTab, setActiveTab] = useState("skills"); // "skills" | "categories"

  const [categories, setCategories] = useState(initialCategories);
  const [skills, setSkills] = useState(initialSkills);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Modals
  const [skillModal, setSkillModal] = useState({ isOpen: false, item: null });
  const [categoryModal, setCategoryModal] = useState({ isOpen: false, item: null });
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    item: null,
    type: null, // "skill" | "category"
    isSubmitting: false,
  });

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const fetchSkills = useCallback(async () => {
    try {
      const qs = selectedCategory ? `?categoryId=${selectedCategory}` : "";
      const res = await fetch(`/api/admin/skills${qs}`);
      const json = await res.json();
      if (json.ok) setSkills(json.data || []);
    } catch {
      setErrorMessage("خطا در دریافت فهرست مهارت‌ها");
    }
  }, [selectedCategory]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/skill-categories");
      const json = await res.json();
      if (json.ok) setCategories(json.data || []);
    } catch {
      setErrorMessage("خطا در دریافت فهرست دسته‌بندی‌های مهارت");
    }
  }, []);

  useEffect(() => {
    fetchSkills();
  }, [fetchSkills]);

  const handleDeleteConfirm = async () => {
    const { item, type } = deleteModal;
    if (!item || !type) return;

    setDeleteModal((prev) => ({ ...prev, isSubmitting: true }));
    setErrorMessage("");

    const endpoint = type === "skill" ? `/api/admin/skills/${item.id}` : `/api/admin/skill-categories/${item.id}`;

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
      setSuccessMessage(type === "skill" ? "مهارت با موفقیت حذف شد." : "دسته‌بندی مهارت با موفقیت حذف شد.");

      if (type === "skill") fetchSkills();
      else {
        fetchCategories();
        fetchSkills();
      }
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
      setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false });
    }
  };

  const filteredSkills = skills.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || s.name.toLowerCase().includes(q) || (s.technology?.name && s.technology.name.toLowerCase().includes(q));
    const matchesCategory = !selectedCategory || s.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const filteredCategories = categories.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    const faName = c.translations?.find((t) => t.language?.code === "fa")?.name || "";
    const enName = c.translations?.find((t) => t.language?.code === "en")?.name || "";
    return !q || c.slug.toLowerCase().includes(q) || faName.toLowerCase().includes(q) || enName.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="مدیریت مهارت‌ها"
        description="مشاهده، ثبت و دسته‌بندی مهارت‌های تخصصی و سطوح تسلط"
        actions={
          activeTab === "skills" ? (
            <Button size="sm" onClick={() => setSkillModal({ isOpen: true, item: null })}>
              مهارت جدید +
            </Button>
          ) : (
            <Button size="sm" onClick={() => setCategoryModal({ isOpen: true, item: null })}>
              دسته‌بندی جدید +
            </Button>
          )
        }
      />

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

      {/* Navigation tabs & filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "skills" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setActiveTab("skills");
              setSearchQuery("");
            }}
          >
            مهارت‌ها ({skills.length})
          </Button>
          <Button
            variant={activeTab === "categories" ? "primary" : "outline"}
            size="sm"
            onClick={() => {
              setActiveTab("categories");
              setSearchQuery("");
            }}
          >
            دسته‌بندی‌های مهارت ({categories.length})
          </Button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {activeTab === "skills" && (
            <div className="w-44">
              <AdminSelect
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs py-1"
              >
                <option value="">همه دسته‌بندی‌ها</option>
                {categories.map((cat) => {
                  const name = cat.translations?.find((t) => t.language?.code === "fa")?.name || cat.slug;
                  return (
                    <option key={cat.id} value={cat.id}>
                      {name}
                    </option>
                  );
                })}
              </AdminSelect>
            </div>
          )}

          <div className="w-48 sm:w-60">
            <AdminInput
              placeholder="جستجو در مهارت‌ها..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      {activeTab === "skills" ? (
        <AdminTable>
          <AdminTableHeader>
            <tr>
              <AdminTableHead>مهارت</AdminTableHead>
              <AdminTableHead>دسته‌بندی</AdminTableHead>
              <AdminTableHead>فناوری مرتبط</AdminTableHead>
              <AdminTableHead>میزان تسلط</AdminTableHead>
              <AdminTableHead className="text-center">ویژه</AdminTableHead>
              <AdminTableHead className="text-center">ترتیب</AdminTableHead>
              <AdminTableHead className="text-center">عملیات</AdminTableHead>
            </tr>
          </AdminTableHeader>
          <AdminTableBody>
            {filteredSkills.length === 0 ? (
              <AdminTableEmpty colSpan={7} message="هیچ مهارتی یافت نشد." />
            ) : (
              filteredSkills.map((s) => {
                const catName = s.category?.translations?.find((t) => t.language?.code === "fa")?.name || s.category?.slug || "—";

                return (
                  <AdminTableRow key={s.id}>
                    <AdminTableCell>
                      <div className="flex items-center gap-2">
                        {s.icon && <span className="text-base">{s.icon}</span>}
                        <span className="font-semibold text-xs text-foreground">{s.name}</span>
                      </div>
                    </AdminTableCell>
                    <AdminTableCell>
                      <Badge variant="outline" className="text-[10px]">
                        {catName}
                      </Badge>
                    </AdminTableCell>
                    <AdminTableCell>
                      {s.technology ? (
                        <span className="font-mono text-xs text-accent">
                          {s.technology.name}
                        </span>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </AdminTableCell>
                    <AdminTableCell>
                      {s.proficiency !== null && s.proficiency !== undefined ? (
                        <div className="flex items-center gap-2 max-w-[140px]">
                          <div className="w-full bg-surface-elevated rounded-full h-1.5 overflow-hidden border border-border">
                            <div
                              className="bg-accent h-full rounded-full transition-all duration-300"
                              style={{ width: `${s.proficiency}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-muted w-7 text-left" dir="ltr">
                            {s.proficiency}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      {s.isFeatured ? (
                        <Badge variant="accent" className="text-[10px]">
                          ویژه
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-muted">عادی</span>
                      )}
                    </AdminTableCell>
                    <AdminTableCell className="text-center font-mono text-xs">
                      {s.displayOrder}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSkillModal({ isOpen: true, item: s })}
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
                              item: s,
                              type: "skill",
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
              <AdminTableHead>دسته‌بندی (فارسی / انگلیسی)</AdminTableHead>
              <AdminTableHead>نامک (Slug)</AdminTableHead>
              <AdminTableHead className="text-center">تعداد مهارت‌ها</AdminTableHead>
              <AdminTableHead className="text-center">ترتیب نمایش</AdminTableHead>
              <AdminTableHead className="text-center">عملیات</AdminTableHead>
            </tr>
          </AdminTableHeader>
          <AdminTableBody>
            {filteredCategories.length === 0 ? (
              <AdminTableEmpty colSpan={5} message="هیچ دسته‌بندی مهارتی یافت نشد." />
            ) : (
              filteredCategories.map((cat) => {
                const fa = cat.translations?.find((t) => t.language?.code === "fa");
                const en = cat.translations?.find((t) => t.language?.code === "en");
                const skillsCount = cat._count?.skills || 0;

                return (
                  <AdminTableRow key={cat.id}>
                    <AdminTableCell>
                      <div className="font-semibold text-xs text-foreground">
                        {fa?.name || "—"}
                      </div>
                      {en?.name && (
                        <div className="text-[11px] text-muted">{en.name}</div>
                      )}
                    </AdminTableCell>
                    <AdminTableCell dir="ltr" className="font-mono text-xs text-muted">
                      {cat.slug}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <Badge variant="outline" className="text-[10px]">
                        {skillsCount} مهارت
                      </Badge>
                    </AdminTableCell>
                    <AdminTableCell className="text-center font-mono text-xs">
                      {cat.displayOrder}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCategoryModal({ isOpen: true, item: cat })}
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
                              item: cat,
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
      )}

      {/* Skill Modal */}
      {skillModal.isOpen && (
        <SkillFormModal
          skill={skillModal.item}
          categories={categories}
          technologies={technologies}
          onClose={() => setSkillModal({ isOpen: false, item: null })}
          onSuccess={() => {
            setSkillModal({ isOpen: false, item: null });
            setSuccessMessage(skillModal.item ? "مهارت به‌روزرسانی شد." : "مهارت جدید با موفقیت ایجاد شد.");
            fetchSkills();
          }}
        />
      )}

      {/* Skill Category Modal */}
      {categoryModal.isOpen && (
        <SkillCategoryFormModal
          category={categoryModal.item}
          onClose={() => setCategoryModal({ isOpen: false, item: null })}
          onSuccess={() => {
            setCategoryModal({ isOpen: false, item: null });
            setSuccessMessage(categoryModal.item ? "دسته‌بندی به‌روزرسانی شد." : "دسته‌بندی جدید ایجاد شد.");
            fetchCategories();
          }}
        />
      )}

      {/* Delete Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false })}
        onConfirm={handleDeleteConfirm}
        title={deleteModal.type === "skill" ? "حذف مهارت" : "حذف دسته‌بندی مهارت"}
        confirmLabel={deleteModal.isSubmitting ? "در حال حذف..." : "تأیید حذف"}
        isDanger={true}
        isLoading={deleteModal.isSubmitting}
        description={
          deleteModal.item ? (
            <div className="space-y-2 text-xs text-muted">
              <p>
                آیا از حذف {deleteModal.type === "skill" ? "مهارت" : "دسته‌بندی"}{" "}
                <strong className="text-foreground">
                  «{deleteModal.item.name || deleteModal.item.slug}»
                </strong>{" "}
                اطمینان دارید؟
              </p>
              {deleteModal.type === "category" && (
                <p className="text-red-400 font-medium">
                  در صورت وجود مهارت‌های زیرمجموعه، حذف دسته‌بندی مسدود خواهد شد.
                </p>
              )}
            </div>
          ) : null
        }
      />
    </div>
  );
}

function SkillFormModal({ skill, categories, technologies, onClose, onSuccess }) {
  const isEditing = Boolean(skill);

  const [name, setName] = useState(skill?.name || "");
  const [categoryId, setCategoryId] = useState(skill?.categoryId || (categories[0]?.id || ""));
  const [technologyId, setTechnologyId] = useState(skill?.technologyId || "");
  const [proficiency, setProficiency] = useState(skill?.proficiency ?? 80);
  const [icon, setIcon] = useState(skill?.icon || "");
  const [isFeatured, setIsFeatured] = useState(Boolean(skill?.isFeatured));
  const [displayOrder, setDisplayOrder] = useState(skill?.displayOrder ?? 0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("نام مهارت الزامی است.");
      return;
    }
    if (!categoryId) {
      setError("انتخاب دسته‌بندی الزامی است.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      name: name.trim(),
      categoryId,
      technologyId: technologyId || null,
      proficiency: proficiency !== "" ? parseInt(proficiency, 10) : null,
      icon: icon.trim() || null,
      isFeatured,
      displayOrder: parseInt(displayOrder, 10) || 0,
    };

    const endpoint = isEditing ? `/api/admin/skills/${skill.id}` : "/api/admin/skills";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "خطا در ذخیره‌سازی مهارت");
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
          {isEditing ? "ویرایش مهارت" : "ثبت مهارت جدید"}
        </h2>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1 text-muted">نام مهارت *</label>
            <AdminInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: TypeScript"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">دسته‌بندی مهارت *</label>
            <AdminSelect
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">انتخاب دسته‌بندی...</option>
              {categories.map((c) => {
                const name = c.translations?.find((t) => t.language?.code === "fa")?.name || c.slug;
                return (
                  <option key={c.id} value={c.id}>
                    {name}
                  </option>
                );
              })}
            </AdminSelect>
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">فناوری مرتبط از کاتالوگ (اختیاری)</label>
            <AdminSelect
              value={technologyId}
              onChange={(e) => setTechnologyId(e.target.value)}
            >
              <option value="">بدون اتصال به فناوری</option>
              {technologies.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </AdminSelect>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-medium text-muted">سطح تسلط ({proficiency}%)</label>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={proficiency}
              onChange={(e) => setProficiency(e.target.value)}
              className="w-full cursor-pointer accent-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">آیکون / ایموجی</label>
              <AdminInput
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="⚛️"
              />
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
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="skill-featured"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="rounded border-border accent-accent"
            />
            <label htmlFor="skill-featured" className="text-xs text-foreground cursor-pointer">
              نمایش به عنوان مهارت ویژه (Featured)
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              انصراف
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              {isEditing ? "ذخیره تغییرات" : "ایجاد مهارت"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SkillCategoryFormModal({ category, onClose, onSuccess }) {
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
      setError("عنوان فارسی دسته‌بندی الزامی است.");
      return;
    }
    if (!slug.trim()) {
      setError("نامک (Slug) الزامی است.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      slug: slug.trim().toLowerCase(),
      displayOrder: parseInt(displayOrder, 10) || 0,
      translations: [
        { languageCode: "fa", name: faName.trim(), status: "PUBLISHED" },
        ...(enName.trim() ? [{ languageCode: "en", name: enName.trim(), status: "PUBLISHED" }] : []),
      ],
    };

    const endpoint = isEditing ? `/api/admin/skill-categories/${category.id}` : "/api/admin/skill-categories";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "خطا در ذخیره‌سازی دسته‌بندی");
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
          {isEditing ? "ویرایش دسته‌بندی مهارت" : "دسته‌بندی مهارت جدید"}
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
              placeholder="مثال: زبان‌های برنامه‌نویسی"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">عنوان انگلیسی (اختیاری)</label>
            <AdminInput
              value={enName}
              onChange={(e) => setEnName(e.target.value)}
              placeholder="e.g. Programming Languages"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">نامک انگلیسی (Slug) *</label>
            <AdminInput
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="programming-languages"
              dir="ltr"
              required
            />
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
