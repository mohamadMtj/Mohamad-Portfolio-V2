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

export function MediaListClient({ initialData }) {
  const [media, setMedia] = useState(initialData?.media || []);
  const [total, setTotal] = useState(initialData?.total || 0);
  const [page, setPage] = useState(initialData?.page || 1);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages || 1);

  const [searchQuery, setSearchQuery] = useState("");
  const [mimeFilter, setMimeFilter] = useState("");

  const [createModal, setCreateModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, item: null, isSubmitting: false });
  const [selectedMedia, setSelectedMedia] = useState(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const fetchMedia = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (mimeFilter) params.set("mimeType", mimeFilter);
      if (page > 1) params.set("page", String(page));

      const res = await fetch(`/api/admin/media?${params.toString()}`);
      const json = await res.json();
      if (json.ok && json.data) {
        setMedia(json.data.media || []);
        setTotal(json.data.total || 0);
        setTotalPages(json.data.totalPages || 1);
      }
    } catch {
      setErrorMessage("خطا در بارگذاری رسانه‌ها");
    }
  }, [searchQuery, mimeFilter, page]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;

    setDeleteModal((prev) => ({ ...prev, isSubmitting: true }));
    setErrorMessage("");

    try {
      const res = await fetch(`/api/admin/media/${deleteModal.item.id}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.message || "خطا در حذف فایل رسانه");
        setDeleteModal({ isOpen: false, item: null, isSubmitting: false });
        return;
      }

      setDeleteModal({ isOpen: false, item: null, isSubmitting: false });
      if (selectedMedia?.id === deleteModal.item.id) setSelectedMedia(null);
      setSuccessMessage("فایل رسانه با موفقیت حذف شد.");
      fetchMedia();
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
      setDeleteModal({ isOpen: false, item: null, isSubmitting: false });
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || isNaN(bytes)) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleCopyUrl = (url) => {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setSuccessMessage("آدرس فایل در حافظه کپی شد.");
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="کتابخانه رسانه‌ها"
        description="مدیریت فایل‌ها، تصاویر پروژه‌ها، لوگوها و فایل‌های بارگذاری‌شده"
        actions={
          <Button size="sm" onClick={() => setCreateModal(true)}>
            ثبت رسانه جدید +
          </Button>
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

      {/* Filter toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-40">
            <AdminSelect
              value={mimeFilter}
              onChange={(e) => {
                setMimeFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs py-1"
            >
              <option value="">همه انواع فایل</option>
              <option value="image/">تصاویر (Image)</option>
              <option value="application/pdf">اسناد PDF</option>
            </AdminSelect>
          </div>

          <div className="w-full sm:w-64">
            <AdminInput
              placeholder="جستجو در نام فایل یا متن جایگزین..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        <span className="text-xs text-muted">
          مجموع {total} فایل رسانه‌ای
        </span>
      </div>

      {/* Media Table */}
      <AdminTable>
        <AdminTableHeader>
          <tr>
            <AdminTableHead>پیش‌نمایش</AdminTableHead>
            <AdminTableHead>نام فایل</AdminTableHead>
            <AdminTableHead>نوع فایل (MIME)</AdminTableHead>
            <AdminTableHead>حجم</AdminTableHead>
            <AdminTableHead>متن جایگزین (Alt)</AdminTableHead>
            <AdminTableHead className="text-center">عملیات</AdminTableHead>
          </tr>
        </AdminTableHeader>
        <AdminTableBody>
          {media.length === 0 ? (
            <AdminTableEmpty colSpan={6} message="هیچ فایل رسانه‌ای یافت نشد." />
          ) : (
            media.map((item) => {
              const isImage = item.mimeType?.startsWith("image/");

              return (
                <AdminTableRow key={item.id}>
                  <AdminTableCell className="w-16">
                    <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center overflow-hidden border border-border">
                      {isImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.fileUrl}
                          alt={item.altText || item.fileName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <span className="text-base">📄</span>
                      )}
                    </div>
                  </AdminTableCell>

                  <AdminTableCell>
                    <div className="font-semibold text-xs text-foreground truncate max-w-[200px]" dir="ltr">
                      {item.fileName}
                    </div>
                    {item.originalName && item.originalName !== item.fileName && (
                      <div className="text-[11px] text-muted truncate max-w-[200px]" dir="ltr">
                        {item.originalName}
                      </div>
                    )}
                  </AdminTableCell>

                  <AdminTableCell>
                    <Badge variant="outline" className="text-[10px] font-mono" dir="ltr">
                      {item.mimeType}
                    </Badge>
                  </AdminTableCell>

                  <AdminTableCell className="text-xs text-muted font-mono" dir="ltr">
                    {formatFileSize(item.fileSize)}
                  </AdminTableCell>

                  <AdminTableCell className="text-xs text-muted max-w-[150px] truncate">
                    {item.altText || "—"}
                  </AdminTableCell>

                  <AdminTableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyUrl(item.fileUrl)}
                        className="h-7 px-2 text-xs"
                        title="کپی پیوند فایل"
                      >
                        کپی لینک
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteModal({ isOpen: true, item, isSubmitting: false })}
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted pt-2">
          <span>
            صفحه {page} از {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              قبلی
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              بعدی
            </Button>
          </div>
        </div>
      )}

      {/* Create Media Modal */}
      {createModal && (
        <CreateMediaModal
          onClose={() => setCreateModal(false)}
          onSuccess={() => {
            setCreateModal(false);
            setSuccessMessage("فایل رسانه‌ای جدید با موفقیت ثبت شد.");
            fetchMedia();
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, item: null, isSubmitting: false })}
        onConfirm={handleDeleteConfirm}
        title="حذف فایل رسانه‌ای"
        confirmLabel={deleteModal.isSubmitting ? "در حال حذف..." : "تأیید حذف"}
        isDanger={true}
        isLoading={deleteModal.isSubmitting}
        description={
          deleteModal.item ? (
            <div className="space-y-2 text-xs text-muted">
              <p>
                آیا از حذف فایل رسانه‌ای{" "}
                <strong className="text-foreground" dir="ltr">«{deleteModal.item.fileName}»</strong>{" "}
                اطمینان دارید؟
              </p>
              <p className="text-red-400 font-medium">
                سیستم به صورت خودکار بررسی می‌کند که فایل در پروژه‌ها، پروفایل یا سوابق استفاده نشده باشد. در صورت استفاده، حذف مسدود خواهد شد.
              </p>
            </div>
          ) : null
        }
      />
    </div>
  );
}

function CreateMediaModal({ onClose, onSuccess }) {
  const [fileName, setFileName] = useState("");
  const [originalName, setOriginalName] = useState("");
  const [mimeType, setMimeType] = useState("image/png");
  const [fileSize, setFileSize] = useState(102400); // 100 KB
  const [fileUrl, setFileUrl] = useState("");
  const [altText, setAltText] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fileName.trim() || !fileUrl.trim()) {
      setError("نام فایل و آدرس دسترسی به فایل الزامی هستند.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      fileName: fileName.trim(),
      originalName: originalName.trim() || fileName.trim(),
      mimeType: mimeType.trim().toLowerCase(),
      fileSize: parseInt(fileSize, 10) || 1024,
      fileUrl: fileUrl.trim(),
      altText: altText.trim() || null,
    };

    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "خطا در ثبت فایل رسانه");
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
        <h2 className="text-base font-bold text-foreground mb-4">ثبت فایل رسانه‌ای جدید</h2>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1 text-muted">نام فایل در سیستم *</label>
            <AdminInput
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="project-hero.png"
              dir="ltr"
              required
            />
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">آدرس ذخیره‌سازی یا URL مستقیم *</label>
            <AdminInput
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="/uploads/project-hero.png یا https://..."
              dir="ltr"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">نوع فایل (MIME)</label>
              <AdminSelect
                value={mimeType}
                onChange={(e) => setMimeType(e.target.value)}
                dir="ltr"
              >
                <option value="image/png">image/png</option>
                <option value="image/jpeg">image/jpeg</option>
                <option value="image/webp">image/webp</option>
                <option value="image/svg+xml">image/svg+xml</option>
                <option value="application/pdf">application/pdf</option>
              </AdminSelect>
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">حجم فایل (بایت)</label>
              <AdminInput
                type="number"
                value={fileSize}
                onChange={(e) => setFileSize(e.target.value)}
                min="1"
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1 text-muted">متن جایگزین (Alt Text)</label>
            <AdminInput
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="توضیح تصویر برای دسترس‌پذیری"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              انصراف
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              ثبت رسانه
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
