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
import { cn } from "@/lib/utils";

const STATUS_LABELS = {
  UNREAD: { label: "خوانده‌نشده", variant: "accent" },
  READ: { label: "خوانده‌شده", variant: "outline" },
  REPLIED: { label: "پاسخ‌داده‌شده", variant: "default" },
  ARCHIVED: { label: "بایگانی", variant: "outline" },
  SPAM: { label: "هرزنامه", variant: "danger" },
};

export function MessagesListClient({ initialData, initialNotifications }) {
  const [messages, setMessages] = useState(initialData?.messages || []);
  const [total, setTotal] = useState(initialData?.total || 0);
  const [page, setPage] = useState(initialData?.page || 1);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages || 1);

  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [notifications, setNotifications] = useState(initialNotifications?.notifications || []);
  const [unreadNotifCount, setUnreadNotifCount] = useState(initialNotifications?.unreadCount || 0);

  const [activeTab, setActiveTab] = useState("messages"); // "messages" | "notifications"
  const [selectedMessage, setSelectedMessage] = useState(null);

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, item: null, isSubmitting: false });
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const fetchMessages = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());
      if (page > 1) params.set("page", String(page));

      const res = await fetch(`/api/admin/messages?${params.toString()}`);
      const json = await res.json();
      if (json.ok && json.data) {
        setMessages(json.data.messages || []);
        setTotal(json.data.total || 0);
        setTotalPages(json.data.totalPages || 1);
      }
    } catch {
      setErrorMessage("خطا در دریافت پیام‌ها");
    }
  }, [statusFilter, searchQuery, page]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  const handleUpdateStatus = async (messageId, newStatus) => {
    try {
      const res = await fetch(`/api/admin/messages/${messageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => prev.map((m) => (m.id === messageId ? data.data : m)));
        if (selectedMessage?.id === messageId) setSelectedMessage(data.data);
        setSuccessMessage(`وضعیت پیام به «${STATUS_LABELS[newStatus]?.label || newStatus}» تغییر یافت.`);
      } else {
        setErrorMessage(data.message || "خطا در تغییر وضعیت پیام");
      }
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.item) return;

    setDeleteModal((prev) => ({ ...prev, isSubmitting: true }));
    setErrorMessage("");

    try {
      const res = await fetch(`/api/admin/messages/${deleteModal.item.id}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.message || "خطا در حذف پیام");
        setDeleteModal({ isOpen: false, item: null, isSubmitting: false });
        return;
      }

      setDeleteModal({ isOpen: false, item: null, isSubmitting: false });
      if (selectedMessage?.id === deleteModal.item.id) setSelectedMessage(null);
      setSuccessMessage("پیام با موفقیت حذف شد.");
      fetchMessages();
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
      setDeleteModal({ isOpen: false, item: null, isSubmitting: false });
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadNotifCount(0);
        setSuccessMessage("تمامی اعلان‌ها به عنوان خوانده‌شده علامت‌گذاری شدند.");
      }
    } catch {
      setErrorMessage("خطا در به‌روزرسانی اعلان‌ها");
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return "";
    try {
      return new Date(isoString).toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const unreadMessagesCount = messages.filter((m) => m.status === "UNREAD").length;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="پیام‌ها و اعلان‌های سامانه"
        description="صندوق ورودی پیام‌های تماس کاربران و اعلان‌های امنیتی و رویدادهای سیستم"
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

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "messages" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("messages")}
          >
            صندوق پیام‌ها {unreadMessagesCount > 0 && `(${unreadMessagesCount} جدید)`}
          </Button>
          <Button
            variant={activeTab === "notifications" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("notifications")}
          >
            اعلان‌های سیستم {unreadNotifCount > 0 && `(${unreadNotifCount})`}
          </Button>
        </div>

        {activeTab === "messages" && (
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="w-36">
              <AdminSelect
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="text-xs py-1"
              >
                <option value="">همه وضعیت‌ها</option>
                <option value="UNREAD">خوانده‌نشده</option>
                <option value="READ">خوانده‌شده</option>
                <option value="REPLIED">پاسخ‌داده‌شده</option>
                <option value="ARCHIVED">بایگانی</option>
                <option value="SPAM">هرزنامه</option>
              </AdminSelect>
            </div>

            <div className="w-48 sm:w-64">
              <AdminInput
                placeholder="جستجو در نام، ایمیل، متن..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        )}
      </div>

      {activeTab === "messages" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Messages Table */}
          <div className={cn("space-y-4", selectedMessage ? "lg:col-span-2" : "lg:col-span-3")}>
            <AdminTable>
              <AdminTableHeader>
                <tr>
                  <AdminTableHead>فرستنده</AdminTableHead>
                  <AdminTableHead>موضوع و متن</AdminTableHead>
                  <AdminTableHead>وضعیت</AdminTableHead>
                  <AdminTableHead>تاریخ ارسال</AdminTableHead>
                  <AdminTableHead className="text-center">عملیات</AdminTableHead>
                </tr>
              </AdminTableHeader>
              <AdminTableBody>
                {messages.length === 0 ? (
                  <AdminTableEmpty colSpan={5} message="هیچ پیامی یافت نشد." />
                ) : (
                  messages.map((m) => {
                    const isSelected = selectedMessage?.id === m.id;
                    const statusInfo = STATUS_LABELS[m.status] || { label: m.status, variant: "outline" };

                    return (
                      <AdminTableRow
                        key={m.id}
                        className={cn(
                          "cursor-pointer transition-colors",
                          m.status === "UNREAD" && "font-semibold bg-accent/5",
                          isSelected && "border-accent bg-surface-elevated"
                        )}
                        onClick={() => {
                          setSelectedMessage(m);
                          if (m.status === "UNREAD") handleUpdateStatus(m.id, "READ");
                        }}
                      >
                        <AdminTableCell>
                          <div className="text-xs text-foreground font-medium">{m.name}</div>
                          <div dir="ltr" className="text-[11px] text-muted truncate max-w-[150px]">
                            {m.email}
                          </div>
                        </AdminTableCell>

                        <AdminTableCell className="max-w-[220px]">
                          <div className="text-xs text-foreground truncate">{m.subject || "بدون موضوع"}</div>
                          <div className="text-[11px] text-muted truncate">{m.message}</div>
                        </AdminTableCell>

                        <AdminTableCell>
                          <Badge variant={statusInfo.variant} className="text-[10px]">
                            {statusInfo.label}
                          </Badge>
                        </AdminTableCell>

                        <AdminTableCell className="text-xs text-muted">
                          {formatDate(m.createdAt)}
                        </AdminTableCell>

                        <AdminTableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedMessage(m);
                                if (m.status === "UNREAD") handleUpdateStatus(m.id, "READ");
                              }}
                              className="h-7 px-2 text-xs"
                            >
                              مشاهده
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => setDeleteModal({ isOpen: true, item: m, isSubmitting: false })}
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
                  صفحه {page} از {totalPages} (مجموع {total} پیام)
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
          </div>

          {/* Message Detail Card */}
          {selectedMessage && (
            <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4 shadow-sm self-start">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="font-bold text-sm text-foreground">جزئیات پیام</h3>
                <button
                  type="button"
                  onClick={() => setSelectedMessage(null)}
                  className="text-muted hover:text-foreground text-xs p-1"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-muted font-medium">فرستنده:</span>{" "}
                  <span className="font-semibold text-foreground">{selectedMessage.name}</span>
                </div>
                <div>
                  <span className="text-muted font-medium">ایمیل:</span>{" "}
                  <a
                    href={`mailto:${selectedMessage.email}?subject=پاسخ: ${selectedMessage.subject || "پیام پورتفولیو"}`}
                    className="text-accent underline font-mono"
                    dir="ltr"
                  >
                    {selectedMessage.email}
                  </a>
                </div>
                {selectedMessage.phone && (
                  <div>
                    <span className="text-muted font-medium">شماره تماس:</span>{" "}
                    <span dir="ltr" className="font-mono text-foreground">
                      {selectedMessage.phone}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-muted font-medium">موضوع:</span>{" "}
                  <span className="text-foreground">{selectedMessage.subject || "—"}</span>
                </div>
                <div>
                  <span className="text-muted font-medium">تاریخ دریافت:</span>{" "}
                  <span className="text-muted">{formatDate(selectedMessage.createdAt)}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-border">
                <span className="block text-muted font-medium mb-1.5 text-xs">متن پیام:</span>
                <div className="rounded-lg bg-surface p-3 text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                  {selectedMessage.message}
                </div>
              </div>

              {/* Status Actions */}
              <div className="pt-3 border-t border-border space-y-2">
                <span className="block text-[11px] text-muted">تغییر وضعیت پیام:</span>
                <div className="flex flex-wrap gap-1.5">
                  {["UNREAD", "READ", "REPLIED", "ARCHIVED", "SPAM"].map((st) => (
                    <Button
                      key={st}
                      variant={selectedMessage.status === st ? "primary" : "outline"}
                      size="sm"
                      onClick={() => handleUpdateStatus(selectedMessage.id, st)}
                      className="text-[11px] h-6 px-2"
                    >
                      {STATUS_LABELS[st]?.label || st}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Quick reply CTA */}
              <div className="pt-2 flex items-center justify-between">
                <a
                  href={`mailto:${selectedMessage.email}?subject=پاسخ: ${encodeURIComponent(selectedMessage.subject || "پیام شما")}`}
                  className="inline-flex items-center justify-center font-medium bg-primary text-foreground shadow-sm hover:bg-primary-hover rounded-lg px-3 py-1.5 text-xs gap-1.5"
                >
                  ✉️ ارسال پاسخ ایمیل
                </a>

                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setDeleteModal({ isOpen: true, item: selectedMessage, isSubmitting: false })}
                  className="h-8 text-xs"
                >
                  حذف پیام
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Notifications Tab */
        <div className="space-y-4 max-w-3xl">
          <div className="flex items-center justify-between pb-2">
            <span className="text-xs text-muted">
              اعلان‌های ثبت‌شده سیستمی ({notifications.length})
            </span>
            {unreadNotifCount > 0 && (
              <Button variant="outline" size="sm" onClick={handleMarkAllNotificationsRead}>
                علامت‌گذاری همه به عنوان خوانده‌شده
              </Button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="rounded-xl border border-border p-8 text-center text-xs text-muted">
              هیچ اعلانی در سیستم ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={cn(
                    "flex items-start justify-between gap-4 p-4 rounded-xl border transition-colors",
                    n.isRead ? "border-border bg-surface-elevated/40" : "border-accent/40 bg-accent/5"
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-foreground">{n.title}</span>
                      <Badge variant={n.type === "CONTACT_MESSAGE" ? "accent" : "outline"} className="text-[10px]">
                        {n.type}
                      </Badge>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-muted leading-relaxed">{n.message}</p>
                    <span className="text-[10px] text-muted/70">{formatDate(n.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, item: null, isSubmitting: false })}
        onConfirm={handleDeleteConfirm}
        title="حذف دائمی پیام"
        confirmLabel={deleteModal.isSubmitting ? "در حال حذف..." : "تأیید حذف"}
        isDanger={true}
        isLoading={deleteModal.isSubmitting}
        description={
          deleteModal.item ? (
            <div className="space-y-2 text-xs text-muted">
              <p>
                آیا از حذف پیام دریافتی از طرف{" "}
                <strong className="text-foreground">«{deleteModal.item.name}»</strong> ({deleteModal.item.email}) اطمینان دارید؟
              </p>
              <p className="text-red-400 font-medium">این عملیات غیرقابل برگشت است.</p>
            </div>
          ) : null
        }
      />
    </div>
  );
}
