"use client";

import { useEffect, useRef, useState } from "react";
import {
  AdminPageHeader,
  AdminInput,
  AlertBanner,
} from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import {
  MAX_HERO_TITLE_LENGTH,
  MAX_ROTATING_TITLES,
  MAX_ROTATION_INTERVAL_SECONDS,
  MIN_ROTATION_INTERVAL_SECONDS,
  cloneInitialHeroJobTitles,
  validateHeroJobTitlesPayload,
} from "@/modules/hero/hero.titles.js";

function toEditableItems(titles, prefix, nextIdRef) {
  return (Array.isArray(titles) ? titles : []).map((text) => ({
    id: `${prefix}-${nextIdRef.current++}`,
    text: String(text || ""),
  }));
}

export function HeroJobTitlesClient({ initialConfig = null }) {
  const nextIdRef = useRef(1);
  const seed = initialConfig || cloneInitialHeroJobTitles();

  const [rotationIntervalSeconds, setRotationIntervalSeconds] = useState(
    String(seed.rotationIntervalSeconds ?? 3)
  );

  const [faStaticTitle, setFaStaticTitle] = useState(seed.locales?.fa?.staticTitle || "");
  const [faTitles, setFaTitles] = useState(() =>
    toEditableItems(seed.locales?.fa?.rotatingTitles, "fa", nextIdRef)
  );
  const [faDraftTitle, setFaDraftTitle] = useState("");

  const [enStaticTitle, setEnStaticTitle] = useState(seed.locales?.en?.staticTitle || "");
  const [enTitles, setEnTitles] = useState(() =>
    toEditableItems(seed.locales?.en?.rotatingTitles, "en", nextIdRef)
  );
  const [enDraftTitle, setEnDraftTitle] = useState("");

  const [activeTab, setActiveTab] = useState("fa"); // "fa" | "en"
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const isFaTab = activeTab === "fa";
  const currentStatic = isFaTab ? faStaticTitle : enStaticTitle;
  const setCurrentStatic = isFaTab ? setFaStaticTitle : setEnStaticTitle;
  const currentList = isFaTab ? faTitles : enTitles;
  const setCurrentList = isFaTab ? setFaTitles : setEnTitles;
  const currentDraft = isFaTab ? faDraftTitle : enDraftTitle;
  const setCurrentDraft = isFaTab ? setFaDraftTitle : setEnDraftTitle;

  const handleAddTitle = () => {
    const trimmed = currentDraft.replace(/\s+/g, " ").trim();
    if (!trimmed) {
      setErrorMessage("لطفاً متن عنوان جدید را وارد کنید.");
      return;
    }
    if (trimmed.length > MAX_HERO_TITLE_LENGTH) {
      setErrorMessage(`طول عنوان نباید بیش از ${MAX_HERO_TITLE_LENGTH} کاراکتر باشد.`);
      return;
    }
    if (currentList.length >= MAX_ROTATING_TITLES) {
      setErrorMessage(`حداکثر ${MAX_ROTATING_TITLES} عنوان چرخشی مجاز است.`);
      return;
    }

    setErrorMessage("");
    setCurrentList((prev) => [
      ...prev,
      { id: `${activeTab}-${nextIdRef.current++}`, text: trimmed },
    ]);
    setCurrentDraft("");
  };

  const handleUpdateItem = (index, value) => {
    setCurrentList((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, text: value } : item))
    );
  };

  const handleDeleteItem = (index) => {
    if (currentList.length <= 1) {
      setErrorMessage("حداقل یک عنوان چرخشی در هر زبان الزامی است.");
      return;
    }
    setErrorMessage("");
    setCurrentList((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMoveItem = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= currentList.length) return;
    setCurrentList((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const payload = {
      rotationIntervalSeconds,
      locales: {
        fa: {
          staticTitle: faStaticTitle,
          rotatingTitles: faTitles.map((item) => item.text),
        },
        en: {
          staticTitle: enStaticTitle,
          rotatingTitles: enTitles.map((item) => item.text),
        },
      },
    };

    const clientCheck = validateHeroJobTitlesPayload(payload);
    if (!clientCheck.ok) {
      if (clientCheck.fieldErrors?.rotationIntervalSeconds) {
        setErrorMessage(
          `فاصله چرخش (Rotation Interval) باید عددی بین ${MIN_ROTATION_INTERVAL_SECONDS} تا ${MAX_ROTATION_INTERVAL_SECONDS} ثانیه باشد.`
        );
      } else if (clientCheck.fieldErrors?.fa_staticTitle || clientCheck.fieldErrors?.fa_rotatingTitles) {
        setActiveTab("fa");
        setErrorMessage("لطفاً عنوان ثابت و تمامی عناوین چرخشی نسخه فارسی را به‌درستی تکمیل کنید.");
      } else {
        setActiveTab("en");
        setErrorMessage("لطفاً عنوان ثابت و تمامی عناوین چرخشی نسخه انگلیسی را به‌درستی تکمیل کنید.");
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/hero-titles", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(clientCheck.data),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.message || "خطا در ذخیره تنظیمات تیترهای شغلی Hero");
        return;
      }

      const saved = data.data;
      if (saved) {
        setRotationIntervalSeconds(String(saved.rotationIntervalSeconds));
        setFaStaticTitle(saved.locales.fa.staticTitle);
        setFaTitles(toEditableItems(saved.locales.fa.rotatingTitles, "fa", nextIdRef));
        setEnStaticTitle(saved.locales.en.staticTitle);
        setEnTitles(toEditableItems(saved.locales.en.rotatingTitles, "en", nextIdRef));
      }
      setSuccessMessage("تنظیمات تیترهای شغلی Hero با موفقیت ذخیره و در سایت اعمال شد.");
    } catch {
      setErrorMessage("خطا در برقراری ارتباط با سرور");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <AdminPageHeader
        title="Hero Job Titles — تیترهای شغلی Hero"
        description="مدیریت عنوان ثابت شغلی، لیست عناوین چرخشی در هر زبان و فاصله زمانی مشترک چرخش"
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

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Shared Rotation Interval Setting */}
        <section className="rounded-2xl border border-border bg-surface-elevated p-5 sm:p-6 space-y-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <label
                htmlFor="hero-rotation-interval"
                className="block font-bold text-sm text-foreground"
              >
                Rotation Interval (Seconds) — فاصله چرخش (ثانیه)
              </label>
              <p className="text-muted text-[11px] leading-relaxed">
                این زمان‌بندی مشترک برای هر دو نسخه فارسی (fa) و انگلیسی (en) اعمال می‌شود (بازه مجاز: {MIN_ROTATION_INTERVAL_SECONDS} تا {MAX_ROTATION_INTERVAL_SECONDS} ثانیه).
              </p>
            </div>
            <div className="w-full sm:w-40 shrink-0">
              <AdminInput
                id="hero-rotation-interval"
                type="number"
                min={MIN_ROTATION_INTERVAL_SECONDS}
                max={MAX_ROTATION_INTERVAL_SECONDS}
                step="0.5"
                value={rotationIntervalSeconds}
                onChange={(e) => setRotationIntervalSeconds(e.target.value)}
                dir="ltr"
              />
            </div>
          </div>
        </section>

        {/* Language Tabs */}
        <div
          role="tablist"
          aria-label="انتخاب زبان برای مدیریت تیترهای شغلی Hero"
          className="flex flex-wrap items-center gap-2 border-b border-border pb-4"
        >
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "fa"}
            variant={activeTab === "fa" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("fa")}
          >
            Persian (fa) — فارسی ({faTitles.length})
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === "en"}
            variant={activeTab === "en" ? "primary" : "outline"}
            size="sm"
            onClick={() => setActiveTab("en")}
          >
            English (en) — انگلیسی ({enTitles.length})
          </Button>
        </div>

        {/* Active Language Editor */}
        <section
          role="tabpanel"
          className="rounded-2xl border border-border bg-surface-elevated p-5 sm:p-6 space-y-6 text-xs"
        >
          <div className="space-y-1.5">
            <label
              htmlFor={`static-title-${activeTab}`}
              className="block font-bold text-sm text-foreground"
            >
              {isFaTab ? "عنوان ثابت اصلی (فارسی)" : "Static Primary Title (English)"}
            </label>
            <p className="text-[11px] text-muted">
              {isFaTab
                ? "این عنوان همیشه به‌صورت ثابت قبل از عناوین چرخشی نمایش داده می‌شود."
                : "Displayed statically alongside the rotating specialization titles."}
            </p>
            <AdminInput
              id={`static-title-${activeTab}`}
              value={currentStatic}
              onChange={(e) => setCurrentStatic(e.target.value)}
              dir={isFaTab ? "rtl" : "ltr"}
              maxLength={MAX_HERO_TITLE_LENGTH}
              placeholder={isFaTab ? "توسعه‌دهنده فول‌استک" : "Full-Stack Developer"}
            />
          </div>

          <div className="border-t border-border pt-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-foreground">
                  {isFaTab ? "لیست عناوین شغلی چرخشی (فارسی)" : "Rotating Job Titles List (English)"}
                </h3>
                <p className="text-[11px] text-muted mt-0.5">
                  عناوین را به ترتیب دلخواه مرتب، ویرایش، اضافه یا حذف کنید (حداقل ۱ و حداکثر {MAX_ROTATING_TITLES} عنوان).
                </p>
              </div>
              <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-mono text-muted">
                {currentList.length} / {MAX_ROTATING_TITLES}
              </span>
            </div>

            <div className="space-y-2.5">
              {currentList.map((item, index) => (
                <div
                  key={item.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl border border-border bg-surface p-2.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated font-mono text-[11px] font-bold text-accent">
                    {index + 1}
                  </span>

                  <div className="flex-1 min-w-[180px]">
                    <AdminInput
                      aria-label={`${isFaTab ? "عنوان فارسی" : "English title"} #${index + 1}`}
                      value={item.text}
                      onChange={(e) => handleUpdateItem(index, e.target.value)}
                      dir={isFaTab ? "rtl" : "ltr"}
                      maxLength={MAX_HERO_TITLE_LENGTH}
                    />
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={index === 0}
                      aria-label={`انتقال مورد ${index + 1} به بالا`}
                      onClick={() => handleMoveItem(index, -1)}
                    >
                      ↑
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={index === currentList.length - 1}
                      aria-label={`انتقال مورد ${index + 1} به پایین`}
                      onClick={() => handleMoveItem(index, 1)}
                    >
                      ↓
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={currentList.length <= 1}
                      aria-label={`حذف مورد ${index + 1}`}
                      onClick={() => handleDeleteItem(index)}
                    >
                      حذف
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add New Title Row */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
              <div className="flex-1">
                <AdminInput
                  aria-label={isFaTab ? "افزودن عنوان فارسی جدید" : "Add new English title"}
                  value={currentDraft}
                  onChange={(e) => setCurrentDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTitle();
                    }
                  }}
                  dir={isFaTab ? "rtl" : "ltr"}
                  maxLength={MAX_HERO_TITLE_LENGTH}
                  placeholder={
                    isFaTab
                      ? "عنوان شغلی جدید را بنویسید..."
                      : "Enter a new job title..."
                  }
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleAddTitle}
                disabled={currentList.length >= MAX_ROTATING_TITLES}
              >
                + افزودن عنوان
              </Button>
            </div>
          </div>
        </section>

        {/* Save Bar */}
        <div className="flex justify-end pt-2">
          <Button type="submit" variant="primary" size="lg" isLoading={isSubmitting}>
            ذخیره تنظیمات تیترهای شغلی Hero
          </Button>
        </div>
      </form>
    </div>
  );
}

export default HeroJobTitlesClient;
