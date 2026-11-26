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
  AdminTextarea,
  AlertBanner,
  ConfirmModal,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { toDateInputValue } from "./experienceDate";

export function ExperienceListClient({ initialExperiences = [], initialEducations = [] }) {
  const [activeTab, setActiveTab] = useState("experience"); // "experience" | "education"

  const [experiences, setExperiences] = useState(initialExperiences);
  const [educations, setEducations] = useState(initialEducations);

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [expModal, setExpModal] = useState({ isOpen: false, item: null });
  const [eduModal, setEduModal] = useState({ isOpen: false, item: null });

  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    item: null,
    type: null, // "experience" | "education"
    isSubmitting: false,
  });

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const fetchExperiences = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/experiences");
      const json = await res.json();
      if (json.ok) setExperiences(json.data || []);
    } catch {
      setErrorMessage("خطا در دریافت فهرست سوابق شغلی");
    }
  }, []);

  const fetchEducations = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/educations");
      const json = await res.json();
      if (json.ok) setEducations(json.data || []);
    } catch {
      setErrorMessage("خطا در دریافت فهرست سوابق تحصیلی");
    }
  }, []);

  const handleDeleteConfirm = async () => {
    const { item, type } = deleteModal;
    if (!item || !type) return;

    setDeleteModal((prev) => ({ ...prev, isSubmitting: true }));
    setErrorMessage("");

    const endpoint = type === "experience" ? `/api/admin/experiences/${item.id}` : `/api/admin/educations/${item.id}`;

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
      setSuccessMessage(type === "experience" ? "سابقه شغلی با موفقیت حذف شد." : "سابقه تحصیلی با موفقیت حذف شد.");

      if (type === "experience") fetchExperiences();
      else fetchEducations();
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
      setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false });
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return "";
    try {
      return new Date(isoString).toLocaleDateString("fa-IR", { year: "numeric", month: "long" });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="سوابق شغلی و تحصیلی"
        description="مدیریت تجربیات کاری حرفه‌ای، مدارک تحصیلی و دستاوردهای آموزشی"
        actions={
          activeTab === "experience" ? (
            <Button size="sm" onClick={() => setExpModal({ isOpen: true, item: null })}>
              سابقه شغلی جدید +
            </Button>
          ) : (
            <Button size="sm" onClick={() => setEduModal({ isOpen: true, item: null })}>
              سابقه تحصیلی جدید +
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

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-4">
        <Button
          variant={activeTab === "experience" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveTab("experience")}
        >
          سوابق شغلی ({experiences.length})
        </Button>
        <Button
          variant={activeTab === "education" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveTab("education")}
        >
          سوابق تحصیلی ({educations.length})
        </Button>
      </div>

      {activeTab === "experience" ? (
        <AdminTable>
          <AdminTableHeader>
            <tr>
              <AdminTableHead>سمت و شرکت</AdminTableHead>
              <AdminTableHead>نوع همکاری</AdminTableHead>
              <AdminTableHead>بازه زمانی</AdminTableHead>
              <AdminTableHead className="text-center">ترتیب</AdminTableHead>
              <AdminTableHead className="text-center">عملیات</AdminTableHead>
            </tr>
          </AdminTableHeader>
          <AdminTableBody>
            {experiences.length === 0 ? (
              <AdminTableEmpty colSpan={5} message="هیچ سابقه شغلی ثبت نشده است." />
            ) : (
              experiences.map((exp) => {
                const fa = exp.translations?.find((t) => t.language?.code === "fa");
                const en = exp.translations?.find((t) => t.language?.code === "en");

                return (
                  <AdminTableRow key={exp.id}>
                    <AdminTableCell>
                      <div className="font-semibold text-xs text-foreground">
                        {fa?.position || "—"}
                      </div>
                      <div className="text-[11px] text-accent flex items-center gap-1.5 mt-0.5">
                        <span>{exp.company}</span>
                        {exp.companyUrl && (
                          <a
                            href={exp.companyUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-muted hover:text-foreground inline-flex"
                          >
                            ↗
                          </a>
                        )}
                      </div>
                      {en?.position && (
                        <div className="text-[10px] text-muted">{en.position}</div>
                      )}
                    </AdminTableCell>
                    <AdminTableCell>
                      <span className="text-xs text-muted">{exp.employmentType || "—"}</span>
                    </AdminTableCell>
                    <AdminTableCell className="text-xs text-muted">
                      <div className="flex items-center gap-1">
                        <span>{formatDate(exp.startDate)}</span>
                        <span>تا</span>
                        {exp.isCurrent ? (
                          <Badge variant="accent" className="text-[10px]">
                            هم‌اکنون
                          </Badge>
                        ) : (
                          <span>{formatDate(exp.endDate) || "—"}</span>
                        )}
                      </div>
                    </AdminTableCell>
                    <AdminTableCell className="text-center font-mono text-xs">
                      {exp.displayOrder}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setExpModal({ isOpen: true, item: exp })}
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
                              item: exp,
                              type: "experience",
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
              <AdminTableHead>مقطع و رشته</AdminTableHead>
              <AdminTableHead>موسسه / دانشگاه</AdminTableHead>
              <AdminTableHead>معدل / درجه</AdminTableHead>
              <AdminTableHead>بازه زمانی</AdminTableHead>
              <AdminTableHead className="text-center">ترتیب</AdminTableHead>
              <AdminTableHead className="text-center">عملیات</AdminTableHead>
            </tr>
          </AdminTableHeader>
          <AdminTableBody>
            {educations.length === 0 ? (
              <AdminTableEmpty colSpan={6} message="هیچ سابقه تحصیلی ثبت نشده است." />
            ) : (
              educations.map((edu) => {
                const fa = edu.translations?.find((t) => t.language?.code === "fa");
                const en = edu.translations?.find((t) => t.language?.code === "en");

                return (
                  <AdminTableRow key={edu.id}>
                    <AdminTableCell>
                      <div className="font-semibold text-xs text-foreground">
                        {fa?.degree} - {fa?.fieldOfStudy}
                      </div>
                      {en?.degree && (
                        <div className="text-[10px] text-muted">
                          {en.degree} in {en.fieldOfStudy}
                        </div>
                      )}
                    </AdminTableCell>
                    <AdminTableCell>
                      <span className="text-xs text-foreground font-medium">{edu.institution}</span>
                    </AdminTableCell>
                    <AdminTableCell>
                      <span className="text-xs text-muted">{fa?.grade || "—"}</span>
                    </AdminTableCell>
                    <AdminTableCell className="text-xs text-muted">
                      <div className="flex items-center gap-1">
                        <span>{formatDate(edu.startDate)}</span>
                        <span>تا</span>
                        {edu.isCurrent ? (
                          <Badge variant="accent" className="text-[10px]">
                            در حال تحصیل
                          </Badge>
                        ) : (
                          <span>{formatDate(edu.endDate) || "—"}</span>
                        )}
                      </div>
                    </AdminTableCell>
                    <AdminTableCell className="text-center font-mono text-xs">
                      {edu.displayOrder}
                    </AdminTableCell>
                    <AdminTableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEduModal({ isOpen: true, item: edu })}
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
                              item: edu,
                              type: "education",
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

      {/* Experience Form Modal */}
      {expModal.isOpen && (
        <ExperienceFormModal
          experience={expModal.item}
          onClose={() => setExpModal({ isOpen: false, item: null })}
          onSuccess={() => {
            setExpModal({ isOpen: false, item: null });
            setSuccessMessage(expModal.item ? "سابقه شغلی به‌روزرسانی شد." : "سابقه شغلی جدید ثبت شد.");
            fetchExperiences();
          }}
        />
      )}

      {/* Education Form Modal */}
      {eduModal.isOpen && (
        <EducationFormModal
          education={eduModal.item}
          onClose={() => setEduModal({ isOpen: false, item: null })}
          onSuccess={() => {
            setEduModal({ isOpen: false, item: null });
            setSuccessMessage(eduModal.item ? "سابقه تحصیلی به‌روزرسانی شد." : "سابقه تحصیلی جدید ثبت شد.");
            fetchEducations();
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, item: null, type: null, isSubmitting: false })}
        onConfirm={handleDeleteConfirm}
        title={deleteModal.type === "experience" ? "حذف سابقه شغلی" : "حذف سابقه تحصیلی"}
        confirmLabel={deleteModal.isSubmitting ? "در حال حذف..." : "تأیید حذف"}
        isDanger={true}
        isLoading={deleteModal.isSubmitting}
        description={
          deleteModal.item ? (
            <div className="space-y-2 text-xs text-muted">
              <p>
                آیا از حذف {deleteModal.type === "experience" ? "سابقه کاری" : "سابقه تحصیلی"}{" "}
                <strong className="text-foreground">
                  «{deleteModal.item.company || deleteModal.item.institution}»
                </strong>{" "}
                اطمینان دارید؟ این عملیات برگشت‌پذیر نیست.
              </p>
            </div>
          ) : null
        }
      />
    </div>
  );
}

function ExperienceFormModal({ experience, onClose, onSuccess }) {
  const isEditing = Boolean(experience);
  const faTrans = experience?.translations?.find((t) => t.language?.code === "fa");
  const enTrans = experience?.translations?.find((t) => t.language?.code === "en");

  const [company, setCompany] = useState(experience?.company || "");
  const [companyUrl, setCompanyUrl] = useState(experience?.companyUrl || "");
  const [employmentType, setEmploymentType] = useState(experience?.employmentType || "تمام وقت");
  const [startDate, setStartDate] = useState(toDateInputValue(experience?.startDate));
  const [endDate, setEndDate] = useState(toDateInputValue(experience?.endDate));
  const [isCurrent, setIsCurrent] = useState(Boolean(experience?.isCurrent));
  const [displayOrder, setDisplayOrder] = useState(experience?.displayOrder ?? 0);

  const [faPosition, setFaPosition] = useState(faTrans?.position || "");
  const [faLocation, setFaLocation] = useState(faTrans?.location || "");
  const [faDesc, setFaDesc] = useState(faTrans?.description || "");

  const [enPosition, setEnPosition] = useState(enTrans?.position || "");
  const [enLocation, setEnLocation] = useState(enTrans?.location || "");
  const [enDesc, setEnDesc] = useState(enTrans?.description || "");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!company.trim()) {
      setError("نام شرکت یا سازمان الزامی است.");
      return;
    }
    if (!startDate) {
      setError("تاریخ شروع الزامی است.");
      return;
    }
    if (!faPosition.trim()) {
      setError("عنوان سمت شغلی به فارسی الزامی است.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      company: company.trim(),
      companyUrl: companyUrl.trim() || null,
      employmentType: employmentType.trim() || null,
      startDate: new Date(startDate).toISOString(),
      endDate: !isCurrent && endDate ? new Date(endDate).toISOString() : null,
      isCurrent,
      displayOrder: parseInt(displayOrder, 10) || 0,
      translations: [
        {
          languageCode: "fa",
          position: faPosition.trim(),
          location: faLocation.trim() || null,
          description: faDesc.trim() || null,
          status: "PUBLISHED",
        },
        ...(enPosition.trim()
          ? [
              {
                languageCode: "en",
                position: enPosition.trim(),
                location: enLocation.trim() || null,
                description: enDesc.trim() || null,
                status: "PUBLISHED",
              },
            ]
          : []),
      ],
    };

    const endpoint = isEditing ? `/api/admin/experiences/${experience.id}` : "/api/admin/experiences";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "خطا در ذخیره‌سازی سابقه شغلی");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-surface-elevated p-6 shadow-2xl my-8">
        <h2 className="text-base font-bold text-foreground mb-4">
          {isEditing ? "ویرایش سابقه شغلی" : "ثبت سابقه شغلی جدید"}
        </h2>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">نام شرکت / سازمان *</label>
              <AdminInput
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="مثال: دیجی‌کالا"
                required
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">وب‌سایت شرکت</label>
              <AdminInput
                value={companyUrl}
                onChange={(e) => setCompanyUrl(e.target.value)}
                placeholder="https://company.com"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">سمت شغلی (فارسی) *</label>
              <AdminInput
                value={faPosition}
                onChange={(e) => setFaPosition(e.target.value)}
                placeholder="توسعه‌دهنده ارشد فرانت‌اند"
                required
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">سمت شغلی (انگلیسی)</label>
              <AdminInput
                value={enPosition}
                onChange={(e) => setEnPosition(e.target.value)}
                placeholder="Senior Frontend Developer"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">نوع همکاری</label>
              <AdminInput
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                placeholder="تمام وقت / پاره وقت / ریموت"
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">تاریخ شروع *</label>
              <AdminInput
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                dir="ltr"
                required
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">تاریخ پایان</label>
              <AdminInput
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={isCurrent}
                dir="ltr"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={isCurrent}
                onChange={(e) => setIsCurrent(e.target.checked)}
                className="rounded border-border accent-accent"
              />
              <span>هم‌اکنون در این شرکت مشغول به کار هستم</span>
            </label>

            <div className="flex items-center gap-2 mr-auto">
              <span className="text-muted">ترتیب:</span>
              <div className="w-16">
                <AdminInput
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  min="0"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">توضیحات فارسی</label>
              <AdminTextarea
                value={faDesc}
                onChange={(e) => setFaDesc(e.target.value)}
                placeholder="توضیحات مربوط به وظایف و دستاوردهای کاری..."
                rows={3}
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">English Description</label>
              <AdminTextarea
                value={enDesc}
                onChange={(e) => setEnDesc(e.target.value)}
                placeholder="Role summary, responsibilities, and achievements..."
                rows={3}
                dir="ltr"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              انصراف
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              {isEditing ? "ذخیره تغییرات" : "ثبت سابقه"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EducationFormModal({ education, onClose, onSuccess }) {
  const isEditing = Boolean(education);
  const faTrans = education?.translations?.find((t) => t.language?.code === "fa");
  const enTrans = education?.translations?.find((t) => t.language?.code === "en");

  const [institution, setInstitution] = useState(education?.institution || "");
  const [startDate, setStartDate] = useState(toDateInputValue(education?.startDate));
  const [endDate, setEndDate] = useState(toDateInputValue(education?.endDate));
  const [isCurrent, setIsCurrent] = useState(Boolean(education?.isCurrent));
  const [displayOrder, setDisplayOrder] = useState(education?.displayOrder ?? 0);

  const [faDegree, setFaDegree] = useState(faTrans?.degree || "");
  const [faField, setFaField] = useState(faTrans?.fieldOfStudy || "");
  const [faGrade, setFaGrade] = useState(faTrans?.grade || "");
  const [faDesc, setFaDesc] = useState(faTrans?.description || "");

  const [enDegree, setEnDegree] = useState(enTrans?.degree || "");
  const [enField, setEnField] = useState(enTrans?.fieldOfStudy || "");
  const [enDesc, setEnDesc] = useState(enTrans?.description || "");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!institution.trim()) {
      setError("نام دانشگاه یا موسسه آموزشی الزامی است.");
      return;
    }
    if (!startDate) {
      setError("تاریخ شروع الزامی است.");
      return;
    }
    if (!faDegree.trim() || !faField.trim()) {
      setError("مقطع و رشته تحصیلی به فارسی الزامی است.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      institution: institution.trim(),
      startDate: new Date(startDate).toISOString(),
      endDate: !isCurrent && endDate ? new Date(endDate).toISOString() : null,
      isCurrent,
      displayOrder: parseInt(displayOrder, 10) || 0,
      translations: [
        {
          languageCode: "fa",
          degree: faDegree.trim(),
          fieldOfStudy: faField.trim(),
          grade: faGrade.trim() || null,
          description: faDesc.trim() || null,
          status: "PUBLISHED",
        },
        ...(enDegree.trim() && enField.trim()
          ? [
              {
                languageCode: "en",
                degree: enDegree.trim(),
                fieldOfStudy: enField.trim(),
                description: enDesc.trim() || null,
                status: "PUBLISHED",
              },
            ]
          : []),
      ],
    };

    const endpoint = isEditing ? `/api/admin/educations/${education.id}` : "/api/admin/educations";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "خطا در ذخیره‌سازی سابقه تحصیلی");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-surface-elevated p-6 shadow-2xl my-8">
        <h2 className="text-base font-bold text-foreground mb-4">
          {isEditing ? "ویرایش سابقه تحصیلی" : "ثبت سابقه تحصیلی جدید"}
        </h2>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error">{error}</AlertBanner>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium mb-1 text-muted">نام دانشگاه / موسسه آموزشی *</label>
            <AdminInput
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="مثال: دانشگاه صنعتی شریف"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">مقطع تحصیلی (فارسی) *</label>
              <AdminInput
                value={faDegree}
                onChange={(e) => setFaDegree(e.target.value)}
                placeholder="کارشناسی / کارشناسی ارشد"
                required
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">رشته تحصیلی (فارسی) *</label>
              <AdminInput
                value={faField}
                onChange={(e) => setFaField(e.target.value)}
                placeholder="مهندسی نرم‌افزار"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">مقطع تحصیلی (انگلیسی)</label>
              <AdminInput
                value={enDegree}
                onChange={(e) => setEnDegree(e.target.value)}
                placeholder="Bachelor's / Master's"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">رشته تحصیلی (انگلیسی)</label>
              <AdminInput
                value={enField}
                onChange={(e) => setEnField(e.target.value)}
                placeholder="Software Engineering"
                dir="ltr"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">معدل / درجه</label>
              <AdminInput
                value={faGrade}
                onChange={(e) => setFaGrade(e.target.value)}
                placeholder="مثال: ۱۸.۵۰"
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">تاریخ شروع *</label>
              <AdminInput
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                dir="ltr"
                required
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">تاریخ پایان</label>
              <AdminInput
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={isCurrent}
                dir="ltr"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={isCurrent}
                onChange={(e) => setIsCurrent(e.target.checked)}
                className="rounded border-border accent-accent"
              />
              <span>در حال حاضر مشغول به تحصیل هستم</span>
            </label>

            <div className="flex items-center gap-2 mr-auto">
              <span className="text-muted">ترتیب:</span>
              <div className="w-16">
                <AdminInput
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  min="0"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1 text-muted">توضیحات فارسی</label>
              <AdminTextarea
                value={faDesc}
                onChange={(e) => setFaDesc(e.target.value)}
                placeholder="توضیحات مربوط به دوره، گرایش یا دستاوردهای علمی..."
                rows={3}
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">English Description</label>
              <AdminTextarea
                value={enDesc}
                onChange={(e) => setEnDesc(e.target.value)}
                placeholder="Academic focus, coursework, or honors..."
                rows={3}
                dir="ltr"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              انصراف
            </Button>
            <Button type="submit" size="sm" isLoading={isSubmitting}>
              {isEditing ? "ذخیره تغییرات" : "ثبت سابقه"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
