"use client";

import { useState, useEffect } from "react";
import {
  AdminPageHeader,
  AdminInput,
  AdminTextarea,
  AdminSwitch,
  AlertBanner,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";

export function ProfileClient({ initialProfile }) {
  const profile = initialProfile || {};
  const faTrans = profile.translations?.find((t) => t.language?.code === "fa");
  const enTrans = profile.translations?.find((t) => t.language?.code === "en");

  // Core fields
  const [email, setEmail] = useState(profile.email || "");
  const [phone, setPhone] = useState(profile.phone || "");
  const [location, setLocation] = useState(profile.location || "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl || "");
  const [isAvailableForHire, setIsAvailableForHire] = useState(profile.isAvailableForHire ?? true);

  // Persian Translation
  const [faName, setFaName] = useState(faTrans?.fullName || "");
  const [faTitle, setFaTitle] = useState(faTrans?.title || "");
  const [faBio, setFaBio] = useState(faTrans?.bio || "");
  const [faAbout, setFaAbout] = useState(faTrans?.aboutMarkdown || "");

  // English Translation
  const [enName, setEnName] = useState(enTrans?.fullName || "");
  const [enTitle, setEnTitle] = useState(enTrans?.title || "");
  const [enBio, setEnBio] = useState(enTrans?.bio || "");
  const [enAbout, setEnAbout] = useState(enTrans?.aboutMarkdown || "");

  // Social Links
  const [socialLinks, setSocialLinks] = useState(profile.socialLinks || []);

  const [activeTab, setActiveTab] = useState("general"); // "general" | "fa" | "en" | "social"
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const handleAddSocialLink = () => {
    setSocialLinks((prev) => [
      ...prev,
      { platform: "", url: "", icon: "", isActive: true, displayOrder: prev.length },
    ]);
  };

  const handleUpdateSocialLink = (index, field, value) => {
    setSocialLinks((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleRemoveSocialLink = (index) => {
    setSocialLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!faName.trim() || !faTitle.trim() || !faBio.trim()) {
      setErrorMessage("تکمیل فیلدهای نام، عنوان و بیوگرافی به زبان فارسی الزامی است.");
      setActiveTab("fa");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    const payload = {
      email: email.trim() || null,
      phone: phone.trim() || null,
      location: location.trim() || null,
      avatarUrl: avatarUrl.trim() || null,
      isAvailableForHire,
      translations: [
        {
          languageCode: "fa",
          fullName: faName.trim(),
          title: faTitle.trim(),
          bio: faBio.trim(),
          aboutMarkdown: faAbout.trim() || null,
        },
        ...(enName.trim() && enTitle.trim() && enBio.trim()
          ? [
              {
                languageCode: "en",
                fullName: enName.trim(),
                title: enTitle.trim(),
                bio: enBio.trim(),
                aboutMarkdown: enAbout.trim() || null,
              },
            ]
          : []),
      ],
      socialLinks: socialLinks
        .filter((s) => s.platform.trim() && s.url.trim())
        .map((s, idx) => ({
          platform: s.platform.trim(),
          url: s.url.trim(),
          icon: s.icon ? s.icon.trim() : null,
          isActive: Boolean(s.isActive),
          displayOrder: idx,
        })),
    };

    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.message || "خطا در به‌روزرسانی پروفایل");
        setIsSubmitting(false);
        return;
      }

      setSuccessMessage("اطلاعات پروفایل با موفقیت به‌روزرسانی شد.");
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <AdminPageHeader
        title="پروفایل و هویت صاحب پورتفولیو"
        description="مدیریت اطلاعات هویتی، متن‌های درباره من و پیوندهای شبکه‌های اجتماعی"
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
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-4">
        <Button
          variant={activeTab === "general" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveTab("general")}
        >
          اطلاعات کلی و تماس
        </Button>
        <Button
          variant={activeTab === "fa" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveTab("fa")}
        >
          محتوای فارسی (fa) *
        </Button>
        <Button
          variant={activeTab === "en" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveTab("en")}
        >
          محتوای انگلیسی (en)
        </Button>
        <Button
          variant={activeTab === "social" ? "primary" : "outline"}
          size="sm"
          onClick={() => setActiveTab("social")}
        >
          شبکه‌های اجتماعی ({socialLinks.length})
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* General Info Tab */}
        {activeTab === "general" && (
          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4 text-xs">
            <h3 className="font-bold text-sm text-foreground mb-4">اطلاعات کلی و تماس</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1 text-muted">آدرس ایمیل تماس</label>
                <AdminInput
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@mohamad.dev"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block font-medium mb-1 text-muted">شماره تماس (اختیاری)</label>
                <AdminInput
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+98 912 345 6789"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1 text-muted">موقعیت مکانی</label>
                <AdminInput
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="تهران، ایران"
                />
              </div>

              <div>
                <label className="block font-medium mb-1 text-muted">آدرس آواتار / تصویر پروفایل</label>
                <AdminInput
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="/images/profile.jpg یا آدرس رسانه"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between">
              <div>
                <span className="font-semibold text-foreground text-xs block">وضعیت آماده به کار (Available for hire)</span>
                <span className="text-muted text-[11px]">نمایش برچسب سبز رنگ در صفحه اصلی برای پذیرش پروژه‌های جدید</span>
              </div>
              <AdminSwitch
                checked={isAvailableForHire}
                onChange={setIsAvailableForHire}
                label="آماده به کار"
              />
            </div>
          </div>
        )}

        {/* Persian Content Tab */}
        {activeTab === "fa" && (
          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4 text-xs">
            <h3 className="font-bold text-sm text-foreground mb-4">محتوای فارسی پروفایل</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1 text-muted">نام و نام خانوادگی کامل *</label>
                <AdminInput
                  value={faName}
                  onChange={(e) => setFaName(e.target.value)}
                  placeholder="محمد ترابی"
                  required
                />
              </div>

              <div>
                <label className="block font-medium mb-1 text-muted">عنوان حرفه‌ای *</label>
                <AdminInput
                  value={faTitle}
                  onChange={(e) => setFaTitle(e.target.value)}
                  placeholder="توسعه‌دهنده ارشد فول‌استک"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">بیوگرافی کوتاه (نمایش در بخش معرفی) *</label>
              <AdminTextarea
                value={faBio}
                onChange={(e) => setFaBio(e.target.value)}
                placeholder="خلاصه‌ای از تخصص و تجربیات حرفه‌ای..."
                rows={3}
                required
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">درباره من تفصیلی (پشتیبانی از Markdown)</label>
              <AdminTextarea
                value={faAbout}
                onChange={(e) => setFaAbout(e.target.value)}
                placeholder="متن کامل معرفی، دیدگاه‌ها و علایق مهندسی..."
                rows={6}
              />
            </div>
          </div>
        )}

        {/* English Content Tab */}
        {activeTab === "en" && (
          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4 text-xs">
            <h3 className="font-bold text-sm text-foreground mb-4">English Profile Content</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1 text-muted">Full Name</label>
                <AdminInput
                  value={enName}
                  onChange={(e) => setEnName(e.target.value)}
                  placeholder="Mohamad Torabi"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block font-medium mb-1 text-muted">Professional Title</label>
                <AdminInput
                  value={enTitle}
                  onChange={(e) => setEnTitle(e.target.value)}
                  placeholder="Senior Full-Stack Engineer"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">Short Bio</label>
              <AdminTextarea
                value={enBio}
                onChange={(e) => setEnBio(e.target.value)}
                placeholder="Brief summary of professional background..."
                rows={3}
                dir="ltr"
              />
            </div>

            <div>
              <label className="block font-medium mb-1 text-muted">Detailed About (Markdown)</label>
              <AdminTextarea
                value={enAbout}
                onChange={(e) => setEnAbout(e.target.value)}
                placeholder="Full markdown text for the English About section..."
                rows={6}
                dir="ltr"
              />
            </div>
          </div>
        )}

        {/* Social Links Tab */}
        {activeTab === "social" && (
          <div className="rounded-2xl border border-border bg-surface-elevated p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-foreground">پیوندهای شبکه‌های اجتماعی</h3>
              <Button type="button" size="sm" onClick={handleAddSocialLink}>
                افزودن پیوند جدید +
              </Button>
            </div>

            {socialLinks.length === 0 ? (
              <p className="text-muted text-center py-6">هیچ پیوند اجتماعی ثبت نشده است.</p>
            ) : (
              <div className="space-y-3">
                {socialLinks.map((s, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row items-center gap-2 p-3 rounded-xl border border-border bg-surface"
                  >
                    <div className="w-full sm:w-36">
                      <AdminInput
                        placeholder="پلتفرم (GitHub/LinkedIn)"
                        value={s.platform}
                        onChange={(e) => handleUpdateSocialLink(idx, "platform", e.target.value)}
                      />
                    </div>

                    <div className="w-full sm:flex-1">
                      <AdminInput
                        placeholder="https://..."
                        value={s.url}
                        onChange={(e) => handleUpdateSocialLink(idx, "url", e.target.value)}
                        dir="ltr"
                      />
                    </div>

                    <div className="w-full sm:w-28">
                      <AdminInput
                        placeholder="آیکون/ایموجی"
                        value={s.icon || ""}
                        onChange={(e) => handleUpdateSocialLink(idx, "icon", e.target.value)}
                      />
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(s.isActive)}
                          onChange={(e) => handleUpdateSocialLink(idx, "isActive", e.target.checked)}
                          className="rounded border-border accent-accent"
                        />
                        <span className="text-[11px] text-muted">فعال</span>
                      </label>

                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => handleRemoveSocialLink(idx)}
                        className="h-8 px-2 text-xs"
                      >
                        حذف
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Global Save Button */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
          <Button type="submit" size="sm" isLoading={isSubmitting}>
            ذخیره تمامی تغییرات پروفایل
          </Button>
        </div>
      </form>
    </div>
  );
}
