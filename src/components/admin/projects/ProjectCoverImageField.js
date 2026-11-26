"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { AdminInput, AlertBanner, FormField } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const CLIENT_ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const CLIENT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

function formatBytes(bytes) {
  if (!bytes || typeof bytes !== "number") return "";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

/**
 * Resolves a safe preview URL for the admin form (excluding local Windows/Unix filesystem paths).
 */
function resolveSafeAdminPreviewUrl(asset, urlFallback) {
  const candidate = asset?.fileUrl || urlFallback || "";
  const trimmed = String(candidate).trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("/media/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  ) {
    return trimmed;
  }
  return null;
}

/**
 * Admin Project Cover Image field supporting:
 * 1. Direct upload from computer (`POST /api/admin/media/upload`)
 * 2. Selection from existing Media Library (`GET /api/admin/media`)
 * 3. Replacing / removing the project cover association without deleting underlying media files.
 *
 * @param {Object} props
 * @param {string|null} props.featuredImageAssetId
 * @param {Object|null} props.featuredImageAsset
 * @param {string} props.featuredImageUrl
 * @param {Function} props.onChangeCover - Called with `{ featuredImageAssetId, featuredImageAsset, featuredImageUrl }`
 * @param {boolean} [props.disabled=false]
 * @param {string|null} [props.error=null]
 * @param {string|null} [props.urlError=null]
 */
export function ProjectCoverImageField({
  featuredImageAssetId = null,
  featuredImageAsset = null,
  featuredImageUrl = "",
  onChangeCover,
  disabled = false,
  error = null,
  urlError = null,
}) {
  const fileInputRef = useRef(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [showManualUrl, setShowManualUrl] = useState(
    Boolean(!featuredImageAssetId && featuredImageUrl)
  );

  // Media Library Picker Modal state
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [mediaList, setMediaList] = useState([]);
  const [isLoadingMedia, setIsLoadingMedia] = useState(false);
  const [pickerError, setPickerError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [stagedAsset, setStagedAsset] = useState(null);

  const previewUrl = resolveSafeAdminPreviewUrl(featuredImageAsset, featuredImageUrl);
  const hasInvalidLegacyPath = Boolean(
    !previewUrl && (featuredImageAsset?.fileUrl || featuredImageUrl)
  );

  const loadLibraryImages = useCallback(async (query = "") => {
    setIsLoadingMedia(true);
    setPickerError("");
    try {
      const params = new URLSearchParams({
        mimeType: "image/",
        limit: "50",
      });
      if (query.trim()) {
        params.set("search", query.trim());
      }
      const res = await fetch(`/api/admin/media?${params.toString()}`, {
        headers: { Accept: "application/json" },
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setPickerError(json.message || "خطا در دریافت تصاویر کتابخانه رسانه.");
        setMediaList([]);
      } else {
        const raw = json.data?.media || [];
        // Keep valid raster images with safe display URLs
        const images = raw.filter(
          (item) =>
            item?.mimeType &&
            item.mimeType !== "image/svg+xml" &&
            resolveSafeAdminPreviewUrl(item, null) !== null
        );
        setMediaList(images);
      }
    } catch {
      setPickerError("خطا در برقراری ارتباط با کتابخانه رسانه.");
      setMediaList([]);
    } finally {
      setIsLoadingMedia(false);
    }
  }, []);

  useEffect(() => {
    if (!isPickerOpen) return;
    loadLibraryImages(searchQuery);
  }, [isPickerOpen, searchQuery, loadLibraryImages]);

  const handleTriggerFilePicker = () => {
    if (disabled || isUploading) return;
    setUploadError("");
    setUploadSuccess("");
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    // Reset input so re-selecting the same file still fires onChange
    event.target.value = "";
    if (!file || isUploading || disabled) return;

    const declaredMime = String(file.type || "").toLowerCase();
    if (declaredMime && !CLIENT_ALLOWED_IMAGE_TYPES.has(declaredMime)) {
      setUploadError("فرمت فایل پشتیبانی نمی‌شود. لطفاً تصویر JPEG، PNG، WebP یا GIF انتخاب کنید.");
      return;
    }

    if (file.size <= 0) {
      setUploadError("فایل انتخاب‌شده خالی است.");
      return;
    }

    if (file.size > CLIENT_MAX_BYTES) {
      setUploadError("حجم فایل از سقف مجاز (۱۰ مگابایت) بیشتر است.");
      return;
    }

    setIsUploading(true);
    setUploadError("");
    setUploadSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/media/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json.ok || !json.data) {
        setUploadError(
          json.message || "خطا در آپلود تصویر. لطفاً فرمت و حجم تصویر را بررسی کنید."
        );
        return;
      }

      const uploadedAsset = json.data;
      onChangeCover({
        featuredImageAssetId: uploadedAsset.id,
        featuredImageAsset: uploadedAsset,
        featuredImageUrl: "",
      });
      setShowManualUrl(false);
      setUploadSuccess("تصویر با موفقیت آپلود، در کتابخانه رسانه ثبت و به پروژه متصل شد.");
    } catch {
      setUploadError("خطا در برقراری ارتباط با سرور هنگام آپلود تصویر.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenPicker = () => {
    if (disabled || isUploading) return;
    setUploadError("");
    setUploadSuccess("");
    setStagedAsset(featuredImageAsset || null);
    setIsPickerOpen(true);
  };

  const handleConfirmPickerSelection = () => {
    if (!stagedAsset) return;
    onChangeCover({
      featuredImageAssetId: stagedAsset.id,
      featuredImageAsset: stagedAsset,
      featuredImageUrl: "",
    });
    setShowManualUrl(false);
    setIsPickerOpen(false);
  };

  const handleRemoveAssociation = () => {
    if (disabled || isUploading) return;
    setUploadError("");
    setUploadSuccess("");
    onChangeCover({
      featuredImageAssetId: null,
      featuredImageAsset: null,
      featuredImageUrl: "",
    });
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface-elevated/40 p-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="block text-sm font-medium text-foreground">
            تصویر کاور پروژه (Project Cover Image)
          </span>
          <p className="text-xs text-muted mt-0.5">
            تصویر جدید از کامپیوتر آپلود کنید (حداکثر ۱۰ مگابایت: JPEG، PNG، WebP، GIF) یا از کتابخانه رسانه انتخاب نمایید.
          </p>
        </div>

        {(featuredImageAssetId || previewUrl || hasInvalidLegacyPath) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemoveAssociation}
            disabled={disabled || isUploading}
            className="text-danger hover:text-danger self-start sm:self-center"
          >
            حذف تصویر از پروژه
          </Button>
        )}
      </div>

      {/* Hidden Native File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileSelected}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={handleTriggerFilePicker}
          isLoading={isUploading}
          disabled={disabled || isUploading}
        >
          {isUploading ? "در حال آپلود تصویر..." : "آپلود از کامپیوتر"}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleOpenPicker}
          disabled={disabled || isUploading}
        >
          انتخاب از کتابخانه رسانه
        </Button>

        <button
          type="button"
          onClick={() => setShowManualUrl((prev) => !prev)}
          disabled={disabled || isUploading}
          className="text-xs text-muted hover:text-foreground underline underline-offset-4 px-1.5 py-1 cursor-pointer"
        >
          {showManualUrl ? "بستن آدرس مستقیم URL" : "ورود آدرس URL خارجی (اختیاری)"}
        </button>
      </div>

      {uploadError && (
        <AlertBanner variant="error" onDismiss={() => setUploadError("")}>
          {uploadError}
        </AlertBanner>
      )}

      {uploadSuccess && (
        <AlertBanner variant="success" onDismiss={() => setUploadSuccess("")}>
          {uploadSuccess}
        </AlertBanner>
      )}

      {(error || urlError) && (
        <p className="text-xs text-danger" role="alert">
          {error || urlError}
        </p>
      )}

      {hasInvalidLegacyPath && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          مسیر فعلی ({featuredImageUrl || featuredImageAsset?.fileUrl}) یک مسیر محلی غیرقابل نمایش در وب است. لطفاً تصویر جدید آپلود کنید یا از کتابخانه رسانه انتخاب نمایید.
        </div>
      )}

      {/* Selected Cover Preview */}
      {previewUrl ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[220px_1fr] items-center rounded-xl border border-border bg-surface p-3">
          <div className="aspect-video w-full overflow-hidden rounded-lg border border-border/80 bg-surface-elevated">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={featuredImageAsset?.altText || "پیش‌نمایش کاور پروژه"}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={featuredImageAssetId ? "accent" : "outline"} className="text-[10px]">
                {featuredImageAssetId ? "متصل به کتابخانه رسانه" : "آدرس خارجی"}
              </Badge>
              {featuredImageAsset?.mimeType && (
                <span className="font-mono text-[10px] text-muted">
                  {featuredImageAsset.mimeType}
                </span>
              )}
              {featuredImageAsset?.fileSize && (
                <span className="font-mono text-[10px] text-muted">
                  {formatBytes(featuredImageAsset.fileSize)}
                </span>
              )}
            </div>

            <p className="font-medium text-foreground truncate" dir="ltr">
              {featuredImageAsset?.originalName || featuredImageAsset?.fileName || previewUrl}
            </p>
            <p className="text-[11px] text-muted truncate" dir="ltr">
              {previewUrl}
            </p>
            <p className="text-[11px] text-muted">
              حذف ارتباط کاور، فایل اصلی را از کتابخانه رسانه پاک نمی‌کند.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border/80 bg-surface/60 px-4 py-6 text-center text-xs text-muted">
          هنوز تصویری برای کاور این پروژه انتخاب نشده است. در صفحات عمومی کارت پروژه با نمای جایگزین بدون تصویر نمایش داده می‌شود.
        </div>
      )}

      {/* Optional Fallback URL Input */}
      {showManualUrl && (
        <FormField
          id="featuredImageUrl"
          label="آدرس مستقیم تصویر (اختیاری)"
          hint="در صورت انتخاب فایل از کتابخانه رسانه، تصویر کتابخانه رسانه اولویت نمایش دارد."
          error={urlError}
        >
          <AdminInput
            id="featuredImageUrl"
            name="featuredImageUrl"
            type="text"
            inputMode="url"
            dir="ltr"
            value={featuredImageUrl}
            onChange={(e) =>
              onChangeCover({
                featuredImageAssetId: e.target.value.trim() ? null : featuredImageAssetId,
                featuredImageAsset: e.target.value.trim() ? null : featuredImageAsset,
                featuredImageUrl: e.target.value,
              })
            }
            placeholder="https://example.com/banner.jpg"
            disabled={disabled || isUploading}
          />
        </FormField>
      )}

      {/* Media Library Picker Modal */}
      {isPickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="media-picker-title"
        >
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h3 id="media-picker-title" className="text-base font-bold text-foreground">
                  انتخاب تصویر کاور از کتابخانه رسانه
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  یک تصویر معتبر انتخاب و تأیید کنید تا بدون ایجاد رکورد تکراری به پروژه متصل شود.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPickerOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-surface-hover hover:text-foreground cursor-pointer"
                aria-label="بستن پنجره انتخاب تصویر"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-b border-border/70 px-5 py-3">
              <div className="flex-1 min-w-[200px]">
                <AdminInput
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو بر اساس نام فایل یا متن جایگزین..."
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => loadLibraryImages(searchQuery)}
                disabled={isLoadingMedia}
              >
                بروزرسانی
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {pickerError && (
                <AlertBanner variant="error" className="mb-4">
                  {pickerError}
                </AlertBanner>
              )}

              {isLoadingMedia ? (
                <div className="py-12 text-center text-xs text-muted">
                  در حال بارگذاری تصاویر کتابخانه رسانه...
                </div>
              ) : mediaList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-10 text-center text-xs text-muted">
                  تصویری در کتابخانه رسانه یافت نشد. می‌توانید از گزینه «آپلود از کامپیوتر» تصویر جدید اضافه کنید.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {mediaList.map((item) => {
                    const isSelected = stagedAsset?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setStagedAsset(item)}
                        className={cn(
                          "group flex flex-col overflow-hidden rounded-xl border text-start transition-all cursor-pointer",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus",
                          isSelected
                            ? "border-accent ring-2 ring-accent/40 bg-surface"
                            : "border-border bg-surface hover:border-primary/50"
                        )}
                      >
                        <div className="aspect-video w-full overflow-hidden bg-background">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.fileUrl}
                            alt={item.altText || item.originalName}
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        </div>
                        <div className="p-2 text-[11px]">
                          <p className="font-medium text-foreground truncate" dir="ltr">
                            {item.originalName || item.fileName}
                          </p>
                          <p className="text-[10px] text-muted mt-0.5 font-mono">
                            {formatBytes(item.fileSize)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3.5">
              <div className="text-xs text-muted min-w-0 truncate">
                {stagedAsset
                  ? `انتخاب شده: ${stagedAsset.originalName || stagedAsset.fileName}`
                  : "یک تصویر را از فهرست بالا انتخاب کنید."}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsPickerOpen(false)}
                >
                  انصراف
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={handleConfirmPickerSelection}
                  disabled={!stagedAsset}
                >
                  تأیید و انتخاب تصویر
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProjectCoverImageField;
