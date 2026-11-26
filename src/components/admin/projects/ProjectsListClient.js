"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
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
  StatusBadge,
  AlertBanner,
  ConfirmModal,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import {
  buildProjectsQueryString,
  getTranslationStatus,
  calculatePagination,
  getPublicPreviewUrl,
  buildStatusUpdatePayload,
} from "./projectUiUtils";

/**
 * Client Component for the Admin Projects list page (/admin/projects).
 * Coordinates API fetching, debounced search, filtering, deterministic sorting,
 * multi-language translation status badges, and pagination.
 *
 * @param {Object} props
 * @param {Array<Object>} [props.categories=[]] - Category catalog from server repository
 */
export function ProjectsListClient({ categories = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // ── State Initialization from URL Search Params ─────────────────────────────
  const initialPage = parseInt(searchParams.get("page"), 10) || 1;
  const initialLimit = parseInt(searchParams.get("limit"), 10) || 10;
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("categoryId") || "";
  const initialStatus = searchParams.get("status") || "";
  const initialFeatured = searchParams.get("isFeatured") || "";
  const initialSortBy = searchParams.get("sortBy") || "displayOrder";
  const initialSortOrder = searchParams.get("sortOrder") || "asc";

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [status, setStatus] = useState(initialStatus);
  const [isFeatured, setIsFeatured] = useState(initialFeatured);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [sortOrder, setSortOrder] = useState(initialSortOrder);
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);

  // Network & Data State
  const [projects, setProjects] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  // Lifecycle Action State
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingKey, setUpdatingKey] = useState("");

  const activeAbortControllerRef = useRef(null);

  // ── Auto-dismiss Success Message (5 seconds) ────────────────────────────────
  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => {
      setSuccessMessage("");
    }, 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  // ── 1. Debounce Search Input (350 ms) ───────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset to page 1 whenever search or filters change
  const handleFilterChange = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  // ── 2. Sync State to URL Search Params ──────────────────────────────────────
  const syncUrlParams = useCallback(
    (currentOptions) => {
      const qs = buildProjectsQueryString(currentOptions);
      const targetUrl = qs ? `${pathname}?${qs}` : pathname;
      router.replace(targetUrl, { scroll: false });
    },
    [pathname, router]
  );

  // ── 3. Fetch Projects from REST API ─────────────────────────────────────────
  const fetchProjects = useCallback(async () => {
    if (activeAbortControllerRef.current) {
      activeAbortControllerRef.current.abort();
    }

    const controller = new AbortController();
    activeAbortControllerRef.current = controller;

    setIsLoading(true);
    setErrorMessage("");

    const queryOptions = {
      page,
      limit,
      search: debouncedSearch,
      categoryId,
      status,
      isFeatured,
      sortBy,
      sortOrder,
    };

    // Keep URL synchronized
    syncUrlParams(queryOptions);

    const queryString = buildProjectsQueryString(queryOptions);
    const endpoint = queryString
      ? `/api/admin/projects?${queryString}`
      : "/api/admin/projects";

    try {
      const response = await fetch(endpoint, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
        },
      });

      // Handle Authentication Expiry
      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(
          result.message || "خطا در برقراری ارتباط با سرویس مدیریت پروژه‌ها"
        );
        setIsLoading(false);
        return;
      }

      if (result.ok && result.data) {
        setProjects(result.data.projects || []);
        setTotalCount(result.data.total || 0);
        setTotalPages(result.data.totalPages || 1);
      } else {
        setErrorMessage("ساختار پاسخ سرور نامعتبر است");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setErrorMessage(
          "امکان برقراری ارتباط با سرور وجود ندارد. وضعیت اتصال اینترنت را بررسی کنید."
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    categoryId,
    status,
    isFeatured,
    sortBy,
    sortOrder,
    syncUrlParams,
  ]);

  useEffect(() => {
    fetchProjects();
    return () => {
      if (activeAbortControllerRef.current) {
        activeAbortControllerRef.current.abort();
      }
    };
  }, [fetchProjects]);

  // ── 4. Filter Reset ─────────────────────────────────────────────────────────
  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategoryId("");
    setStatus("");
    setIsFeatured("");
    setSortBy("displayOrder");
    setSortOrder("asc");
    setPage(1);
    setLimit(10);
  };

  const hasActiveFilters = Boolean(
    searchInput ||
      categoryId ||
      status ||
      isFeatured ||
      sortBy !== "displayOrder" ||
      sortOrder !== "asc"
  );

  // ── 5. Quick Status Change for Single Translation ──────────────────────────
  const handleUpdateTranslationStatus = async (projectId, langCode, newStatus) => {
    if (updatingKey || isDeleting) return;

    const currentProject = projects.find((p) => p.id === projectId);
    if (!currentProject) return;

    const currentTrans = getTranslationStatus(currentProject, langCode);
    if (currentTrans.status === newStatus) return;

    const key = `${projectId}:${langCode}`;
    setUpdatingKey(key);
    setErrorMessage("");

    try {
      const payload = buildStatusUpdatePayload(langCode, newStatus);
      const response = await fetch(`/api/admin/projects/${projectId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message || "خطا در به‌روزرسانی وضعیت ترجمه");
        return;
      }

      if (result.ok && result.data) {
        setProjects((prev) =>
          prev.map((p) => (p.id === projectId ? result.data : p))
        );
        const langLabel = langCode === "fa" ? "فارسی" : "انگلیسی";
        const statusLabels = {
          PUBLISHED: "منتشر شده",
          DRAFT: "پیش‌نویس",
          ARCHIVED: "بایگانی شده",
        };
        const statusLabel = statusLabels[newStatus] || newStatus;
        setSuccessMessage(
          `وضعیت نسخه ${langLabel} پروژه «${currentProject.slug}» به «${statusLabel}» تغییر یافت.`
        );
      } else {
        setErrorMessage("ساختار پاسخ سرور پس از تغییر وضعیت نامعتبر است");
      }
    } catch (err) {
      setErrorMessage(
        "امکان برقراری ارتباط با سرور وجود ندارد. وضعیت اتصال شبکه را بررسی کنید."
      );
    } finally {
      setUpdatingKey("");
    }
  };

  // ── 6. Permanent Delete Confirmation Handler ────────────────────────────────
  const handleConfirmDelete = async () => {
    if (!projectToDelete || isDeleting) return;

    setIsDeleting(true);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/admin/projects/${projectToDelete.id}`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message || "خطا در حذف دائمی پروژه");
        setIsDeleting(false);
        setProjectToDelete(null);
        return;
      }

      const deletedSlug = projectToDelete.slug;
      setProjectToDelete(null);
      setIsDeleting(false);
      setSuccessMessage(`پروژه «${deletedSlug}» با موفقیت حذف شد.`);

      // If the deleted project was the last item on the page and page > 1, decrement page
      if (projects.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchProjects();
      }
    } catch (err) {
      setErrorMessage(
        "امکان برقراری ارتباط با سرور برای حذف وجود ندارد. وضعیت شبکه را بررسی کنید."
      );
      setIsDeleting(false);
      setProjectToDelete(null);
    }
  };

  // Pagination Indicators
  const pagination = calculatePagination({
    total: totalCount,
    page,
    limit,
  });

  return (
    <div className="space-y-6">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <AdminPageHeader
        title="مدیریت پروژه‌ها"
        description="مشاهده، فیلتر و مدیریت پروژه‌های پورتفولیو به تفکیک زبان‌های سیستم"
        actions={
          <Link
            href="/admin/projects/new"
            className="inline-flex cursor-pointer select-none items-center justify-center font-medium transition-colors duration-150 bg-primary text-foreground shadow-sm hover:bg-primary-hover active:opacity-90 rounded-lg px-3 py-1.5 text-xs gap-1.5"
            title="ثبت پروژه جدید"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>پروژه جدید</span>
          </Link>
        }
      />

      {/* ── Alerts ───────────────────────────────────────────────────────────── */}
      {errorMessage && (
        <AlertBanner
          variant="error"
          title="خطا"
          onDismiss={() => setErrorMessage("")}
        >
          {errorMessage}
        </AlertBanner>
      )}

      {successMessage && (
        <AlertBanner
          variant="success"
          title="عملیات موفق"
          onDismiss={() => setSuccessMessage("")}
        >
          {successMessage}
        </AlertBanner>
      )}

      {infoMessage && (
        <AlertBanner
          variant="info"
          title="اطلاعیه سامانه"
          onDismiss={() => setInfoMessage("")}
        >
          {infoMessage}
        </AlertBanner>
      )}

      {/* ── Filter Toolbar ──────────────────────────────────────────────────── */}
      <section
        aria-label="فیلترها و جستجوی پروژه‌ها"
        className="rounded-xl border border-border bg-surface-elevated/40 p-4 shadow-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="lg:col-span-2">
            <AdminInput
              id="project-search"
              placeholder="جستجو در عنوان یا نامک پروژه..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              prefix={
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
              suffix={
                searchInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setDebouncedSearch("");
                      setPage(1);
                    }}
                    aria-label="پاک کردن جستجو"
                    className="text-muted hover:text-foreground pointer-events-auto p-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                ) : null
              }
            />
          </div>

          {/* Category Filter */}
          <div>
            <AdminSelect
              id="filter-category"
              value={categoryId}
              onChange={handleFilterChange(setCategoryId)}
              aria-label="فیلتر دسته‌بندی"
            >
              <option value="">همه دسته‌بندی‌ها</option>
              {categories.map((cat) => {
                const faName = cat.translations?.find((t) => t.language?.code === "fa")?.name;
                return (
                  <option key={cat.id} value={cat.id}>
                    {faName || cat.slug}
                  </option>
                );
              })}
            </AdminSelect>
          </div>

          {/* Status Filter */}
          <div>
            <AdminSelect
              id="filter-status"
              value={status}
              onChange={handleFilterChange(setStatus)}
              aria-label="فیلتر وضعیت انتشار"
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="PUBLISHED">منتشر شده</option>
              <option value="DRAFT">پیش‌نویس</option>
              <option value="ARCHIVED">بایگانی</option>
            </AdminSelect>
          </div>

          {/* Featured Filter */}
          <div>
            <AdminSelect
              id="filter-featured"
              value={isFeatured}
              onChange={handleFilterChange(setIsFeatured)}
              aria-label="فیلتر پروژه‌های ویژه"
            >
              <option value="">همه پروژه‌ها</option>
              <option value="true">فقط پروژه‌های ویژه</option>
              <option value="false">پروژه‌های عادی</option>
            </AdminSelect>
          </div>
        </div>

        {/* Secondary Row: Sorting & Reset */}
        <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-muted select-none">مرتب‌سازی بر اساس:</span>
            <div className="w-36">
              <AdminSelect
                id="filter-sort-by"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="py-1 text-xs"
                aria-label="فیلد مرتب‌سازی"
              >
                <option value="displayOrder">ترتیب نمایش</option>
                <option value="createdAt">تاریخ ایجاد</option>
                <option value="updatedAt">تاریخ به‌روزرسانی</option>
              </AdminSelect>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
                setPage(1);
              }}
              title={sortOrder === "asc" ? "صعودی (تغییر به نزولی)" : "نزولی (تغییر به صعودی)"}
              className="py-1 px-2.5 text-xs h-8"
              aria-label={`جهت مرتب‌سازی: ${sortOrder === "asc" ? "صعودی" : "نزولی"}`}
            >
              <span className="flex items-center gap-1.5">
                {sortOrder === "asc" ? (
                  <>
                    <span>صعودی</span>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                    </svg>
                  </>
                ) : (
                  <>
                    <span>نزولی</span>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </>
                )}
              </span>
            </Button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-accent hover:underline flex items-center gap-1 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>بازنشانی فیلترها</span>
            </button>
          )}
        </div>
      </section>

      {/* ── Table Container ─────────────────────────────────────────────────── */}
      <section aria-label="فهرست پروژه‌ها" className="space-y-4">
        {isLoading && projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 rounded-xl border border-border bg-surface-elevated/40 space-y-3">
            <svg
              className="animate-spin h-7 w-7 text-accent"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            <p className="text-xs text-muted" role="status">در حال دریافت پروژه‌ها از سرور...</p>
          </div>
        ) : (
          <AdminTable>
            <AdminTableHeader>
              <tr>
                <AdminTableHead>پروژه (عنوان و نامک)</AdminTableHead>
                <AdminTableHead>دسته‌بندی</AdminTableHead>
                <AdminTableHead>وضعیت زبان‌ها</AdminTableHead>
                <AdminTableHead className="text-center">ویژه</AdminTableHead>
                <AdminTableHead className="text-center">ترتیب</AdminTableHead>
                <AdminTableHead>تاریخ به‌روزرسانی</AdminTableHead>
                <AdminTableHead className="text-center">عملیات</AdminTableHead>
              </tr>
            </AdminTableHeader>

            <AdminTableBody>
              {projects.length === 0 ? (
                <AdminTableEmpty
                  colSpan={7}
                  message="هیچ پروژه‌ای با شرایط فیلتر انتخاب‌شده یافت نشد."
                />
              ) : (
                projects.map((project) => {
                  const faTrans = getTranslationStatus(project, "fa");
                  const enTrans = getTranslationStatus(project, "en");
                  const categoryName =
                    project.category?.translations?.find(
                      (t) => t.language?.code === "fa"
                    )?.name ||
                    project.category?.slug ||
                    "—";

                  return (
                    <AdminTableRow key={project.id}>
                      {/* 1. Title & Slug */}
                      <AdminTableCell className="max-w-[240px]">
                        <div className="font-semibold text-foreground text-xs truncate">
                          {faTrans.title || enTrans.title || project.slug}
                        </div>
                        <div dir="ltr" className="font-mono text-[11px] text-muted truncate mt-0.5">
                          {project.slug}
                        </div>
                      </AdminTableCell>

                      {/* 2. Category */}
                      <AdminTableCell>
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                          {categoryName}
                        </Badge>
                      </AdminTableCell>

                      {/* 3. Multi-language Translation Statuses (Independent) */}
                      <AdminTableCell>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                          {/* Persian Status Quick Action */}
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-muted font-medium">فا:</span>
                            {faTrans.exists ? (
                              <select
                                value={faTrans.status}
                                disabled={updatingKey === `${project.id}:fa` || isDeleting}
                                onChange={(e) =>
                                  handleUpdateTranslationStatus(project.id, "fa", e.target.value)
                                }
                                aria-label={`تغییر وضعیت نسخه فارسی پروژه ${project.slug}`}
                                className={cn(
                                  "h-6 rounded px-1.5 py-0.5 text-[10px] font-medium border transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-accent",
                                  faTrans.status === "PUBLISHED" && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                                  faTrans.status === "DRAFT" && "bg-amber-500/10 text-amber-400 border-amber-500/20",
                                  faTrans.status === "ARCHIVED" && "bg-muted/10 text-muted border-border",
                                  updatingKey === `${project.id}:fa` && "opacity-50 cursor-wait"
                                )}
                              >
                                <option value="DRAFT" className="bg-surface text-foreground">پیش‌نویس</option>
                                <option value="PUBLISHED" className="bg-surface text-foreground">منتشر شده</option>
                                <option value="ARCHIVED" className="bg-surface text-foreground">بایگانی</option>
                              </select>
                            ) : (
                              <span className="rounded bg-surface px-1.5 py-0.5 text-[9px] text-muted border border-border">
                                ترجمه نشده
                              </span>
                            )}
                          </div>

                          <span className="hidden sm:inline text-border">|</span>

                          {/* English Status Quick Action */}
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-muted font-medium">EN:</span>
                            {enTrans.exists ? (
                              <select
                                value={enTrans.status}
                                disabled={updatingKey === `${project.id}:en` || isDeleting}
                                onChange={(e) =>
                                  handleUpdateTranslationStatus(project.id, "en", e.target.value)
                                }
                                aria-label={`Change English status for project ${project.slug}`}
                                className={cn(
                                  "h-6 rounded px-1.5 py-0.5 text-[10px] font-medium border transition-colors cursor-pointer focus:outline-none focus:ring-1 focus:ring-accent",
                                  enTrans.status === "PUBLISHED" && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                                  enTrans.status === "DRAFT" && "bg-amber-500/10 text-amber-400 border-amber-500/20",
                                  enTrans.status === "ARCHIVED" && "bg-muted/10 text-muted border-border",
                                  updatingKey === `${project.id}:en` && "opacity-50 cursor-wait"
                                )}
                              >
                                <option value="DRAFT" className="bg-surface text-foreground">Draft</option>
                                <option value="PUBLISHED" className="bg-surface text-foreground">Published</option>
                                <option value="ARCHIVED" className="bg-surface text-foreground">Archived</option>
                              </select>
                            ) : (
                              <span className="rounded bg-surface px-1.5 py-0.5 text-[9px] text-muted/60 border border-border/50">
                                Not Translated
                              </span>
                            )}
                          </div>
                        </div>
                      </AdminTableCell>

                      {/* 4. Featured Indicator */}
                      <AdminTableCell className="text-center">
                        {project.isFeatured ? (
                          <span
                            title="پروژه ویژه"
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-accent"
                          >
                            <svg className="w-3.5 h-3.5 fill-accent" viewBox="0 0 20 20">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                            <span>ویژه</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted/70">عادی</span>
                        )}
                      </AdminTableCell>

                      {/* 5. Display Order */}
                      <AdminTableCell className="text-center font-mono text-xs text-foreground/80">
                        {project.displayOrder}
                      </AdminTableCell>

                      {/* 6. Updated At */}
                      <AdminTableCell className="text-xs text-muted" dir="ltr">
                        {project.updatedAt
                          ? new Date(project.updatedAt).toLocaleDateString("fa-IR")
                          : "—"}
                      </AdminTableCell>

                      {/* 7. Actions */}
                      <AdminTableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          {/* Persian Public Preview Link */}
                          {getPublicPreviewUrl(project.slug, "fa", faTrans.status) && (
                            <a
                              href={getPublicPreviewUrl(project.slug, "fa", faTrans.status)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`مشاهده عمومی (فا): ${project.slug}`}
                              aria-label={`مشاهده عمومی نسخه فارسی پروژه ${project.slug}`}
                              className="inline-flex items-center gap-0.5 rounded-md px-1.5 h-7 text-xs text-muted hover:text-accent hover:bg-surface-elevated transition-colors"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              <span className="text-[9px] font-bold">فا</span>
                            </a>
                          )}

                          {/* English Public Preview Link */}
                          {getPublicPreviewUrl(project.slug, "en", enTrans.status) && (
                            <a
                              href={getPublicPreviewUrl(project.slug, "en", enTrans.status)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`View public (EN): ${project.slug}`}
                              aria-label={`مشاهده عمومی نسخه انگلیسی پروژه ${project.slug}`}
                              className="inline-flex items-center gap-0.5 rounded-md px-1.5 h-7 text-xs text-muted hover:text-accent hover:bg-surface-elevated transition-colors"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              <span className="text-[9px] font-bold">EN</span>
                            </a>
                          )}

                          {/* Edit Project Link */}
                          <Link
                            href={`/admin/projects/${project.id}/edit`}
                            title="ویرایش پروژه"
                            aria-label={`ویرایش پروژه ${project.slug}`}
                            className="inline-flex items-center justify-center rounded-md p-1.5 h-7 text-xs text-muted hover:text-foreground hover:bg-surface-elevated transition-colors"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </Link>

                          {/* Delete Project Button */}
                          <button
                            type="button"
                            onClick={() => setProjectToDelete(project)}
                            disabled={isDeleting || Boolean(updatingKey)}
                            title="حذف دائمی پروژه"
                            aria-label={`حذف دائمی پروژه ${project.slug}`}
                            className="inline-flex items-center justify-center rounded-md p-1.5 h-7 text-xs text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </AdminTableCell>
                    </AdminTableRow>
                  );
                })
              )}
            </AdminTableBody>
          </AdminTable>
        )}

        {/* ── Pagination Footer ──────────────────────────────────────────────── */}
        {totalCount > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 text-xs">
            {/* Total Indicator */}
            <div className="text-muted">
              نمایش <span className="font-semibold text-foreground font-mono">{pagination.startItem}</span> تا{" "}
              <span className="font-semibold text-foreground font-mono">{pagination.endItem}</span> از مجموع{" "}
              <span className="font-semibold text-foreground font-mono">{totalCount}</span> پروژه
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-3">
              {/* Page Size Select */}
              <div className="flex items-center gap-1.5">
                <span className="text-muted select-none">تعداد در صفحه:</span>
                <div className="w-16">
                  <AdminSelect
                    id="page-limit"
                    value={limit}
                    onChange={(e) => {
                      setLimit(parseInt(e.target.value, 10));
                      setPage(1);
                    }}
                    className="py-1 text-xs"
                    aria-label="تعداد آیتم‌ها در صفحه"
                  >
                    <option value="10">۱۰</option>
                    <option value="20">۲۰</option>
                    <option value="50">۵۰</option>
                  </AdminSelect>
                </div>
              </div>

              {/* Prev / Next Buttons */}
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrev || isLoading}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  aria-label="صفحه قبلی"
                  className="h-8 px-2.5 text-xs"
                >
                  <svg className="w-4 h-4 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                  <span className="hidden sm:inline">قبلی</span>
                </Button>

                <span className="px-3 py-1 font-mono text-xs text-foreground bg-surface-elevated rounded border border-border">
                  {page} / {pagination.totalPages}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNext || isLoading}
                  onClick={() => setPage((prev) => Math.min(pagination.totalPages, prev + 1))}
                  aria-label="صفحه بعدی"
                  className="h-8 px-2.5 text-xs"
                >
                  <span className="hidden sm:inline">بعدی</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── Permanent Delete Confirmation Modal ───────────────────────────────── */}
      <ConfirmModal
        isOpen={Boolean(projectToDelete)}
        onClose={() => {
          if (!isDeleting) setProjectToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="حذف دائمی پروژه"
        confirmLabel={isDeleting ? "در حال حذف..." : "حذف دائمی"}
        cancelLabel="انصراف"
        isDanger={true}
        isLoading={isDeleting}
        description={
          projectToDelete ? (
            <div className="space-y-2 text-xs leading-relaxed text-muted">
              <p>
                آیا از حذف دائمی پروژه{" "}
                <strong className="text-foreground font-semibold">
                  «{getTranslationStatus(projectToDelete, "fa").title || getTranslationStatus(projectToDelete, "en").title || projectToDelete.slug}»
                </strong>{" "}
                با نامک{" "}
                <code dir="ltr" className="font-mono text-accent px-1 py-0.5 bg-surface rounded text-[11px]">
                  {projectToDelete.slug}
                </code>{" "}
                اطمینان دارید؟
              </p>
              <p className="text-red-400 font-medium">
                این عملیات برگشت‌پذیر نیست. تمامی ترجمه‌ها، سوابق و پیوندهای رسانه‌ای این پروژه حذف خواهند شد.
              </p>
              <p className="text-[11px] text-muted/80">
                توجه: فایل‌های رسانه‌ای در کتابخانه رسانه و فناوری‌های سراسری بدون تغییر باقی می‌مانند.
              </p>
            </div>
          ) : null
        }
      />
    </div>
  );
}

export default ProjectsListClient;
