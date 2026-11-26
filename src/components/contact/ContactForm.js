"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

/**
 * Interactive Contact Form Component (Client Component).
 * Provides client-side validation, anti-bot honeypot protection,
 * accessible ARIA markup, and localized feedback states.
 *
 * @param {Object} props
 * @param {Object} props.dict - Dictionary namespace for contactPage (dict.contactPage)
 * @param {"fa"|"en"} [props.locale="fa"] - Active locale
 */
export function ContactForm({ dict, locale = "fa" }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "", // Honeypot field
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState("idle"); // "idle" | "submitting" | "success" | "error"
  const [serverErrorMessage, setServerErrorMessage] = useState("");

  const isFa = locale === "fa";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear specific field error when user types
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (serverErrorMessage) {
      setServerErrorMessage("");
    }
  };

  const validateClientSide = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = dict?.requiredName || (isFa ? "نام خود را وارد کنید" : "Name is required");
    } else if (formData.name.trim().length < 2) {
      errors.name = dict?.tooShortName || (isFa ? "نام باید حداقل ۲ حرف باشد" : "Name must be at least 2 characters");
    }

    if (!formData.email.trim()) {
      errors.email = dict?.requiredEmail || (isFa ? "ایمیل خود را وارد کنید" : "Email is required");
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        errors.email = dict?.invalidEmail || (isFa ? "فرمت ایمیل نامعتبر است" : "Invalid email format");
      }
    }

    if (!formData.message.trim()) {
      errors.message = dict?.requiredMessage || (isFa ? "متن پیام را وارد کنید" : "Message is required");
    } else if (formData.message.trim().length < 10) {
      errors.message = dict?.tooShortMessage || (isFa ? "پیام باید حداقل ۱۰ حرف باشد" : "Message must be at least 10 characters");
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === "submitting") return;

    // Client-side pre-validation
    const errors = validateClientSide();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setStatus("submitting");
    setServerErrorMessage("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          subject: formData.subject || undefined,
          message: formData.message,
          website: formData.website, // Honeypot field
          locale,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 201 && data.success) {
        setStatus("success");
        setFormData({
          name: "",
          email: "",
          subject: "",
          message: "",
          website: "",
        });
        setFieldErrors({});
      } else if (response.status === 429) {
        setStatus("error");
        if (data.error === "DUPLICATE_SUBMISSION") {
          setServerErrorMessage(
            dict?.duplicateError ||
              (isFa
                ? "پیام مشابهی به تازگی ارسال شده است. لطفاً کمی صبر کنید."
                : "A duplicate message was recently sent. Please wait a moment.")
          );
        } else {
          setServerErrorMessage(
            dict?.rateLimitError ||
              (isFa
                ? "تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً چند دقیقه بعد تلاش کنید."
                : "Too many requests. Please try again in a few minutes.")
          );
        }
      } else if (response.status === 400 && data.fieldErrors) {
        setStatus("error");
        const mappedErrors = {};
        for (const [key, code] of Object.entries(data.fieldErrors)) {
          if (code === "REQUIRED") {
            mappedErrors[key] = dict?.[`required${key.charAt(0).toUpperCase() + key.slice(1)}`] || "Required";
          } else if (code === "INVALID_EMAIL") {
            mappedErrors[key] = dict?.invalidEmail || "Invalid email";
          } else if (code === "TOO_SHORT") {
            mappedErrors[key] = dict?.[`tooShort${key.charAt(0).toUpperCase() + key.slice(1)}`] || "Too short";
          } else if (code === "TOO_LONG") {
            mappedErrors[key] = dict?.[`tooLong${key.charAt(0).toUpperCase() + key.slice(1)}`] || "Too long";
          }
        }
        setFieldErrors(mappedErrors);
      } else {
        setStatus("error");
        setServerErrorMessage(
          dict?.serverError ||
            (isFa
              ? "متأسفانه در ثبت پیام خطایی رخ داد. لطفاً بعداً دوباره امتحان کنید."
              : "An unexpected error occurred. Please try again later.")
        );
      }
    } catch {
      setStatus("error");
      setServerErrorMessage(
        dict?.networkError ||
          (isFa
            ? "خطا در برقراری ارتباط با سرور. لطفاً اتصال اینترنت خود را بررسی کنید."
            : "Network error. Please check your connection and try again.")
      );
    }
  };

  const handleReset = () => {
    setStatus("idle");
    setServerErrorMessage("");
    setFieldErrors({});
  };

  return (
    <Card
      variant="default"
      className="rounded-2xl border border-border bg-surface p-6 sm:p-8 lg:p-9 shadow-sm transition-colors duration-200"
    >
      {status === "success" ? (
        <div className="flex flex-col items-center justify-center py-8 text-center" role="status">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-success/40 bg-success-muted text-success shadow-sm">
            <svg
              className="h-7 w-7"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          </div>

          <h3 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {dict?.successTitle || (isFa ? "پیام شما با موفقیت ارسال شد" : "Message Sent Successfully")}
          </h3>

          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted sm:text-base">
            {dict?.successMessage ||
              (isFa
                ? "از پیام شما سپاسگزارم. در اسرع وقت پاسخ شما را خواهم داد."
                : "Thank you for reaching out. I will respond to your message as soon as possible.")}
          </p>

          <div className="mt-6">
            <Button type="button" variant="outline" size="md" onClick={handleReset}>
              {dict?.sendAnotherMessage || (isFa ? "ارسال پیام جدید" : "Send Another Message")}
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1 pb-1">
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {dict?.formTitle || (isFa ? "ارسال پیام" : "Send a Message")}
            </h2>
            {dict?.formDescription && (
              <p className="text-sm leading-relaxed text-text-secondary">{dict.formDescription}</p>
            )}
          </div>

          {/* Hidden Honeypot Field */}
          <div
            className="hidden"
            aria-hidden="true"
            style={{ display: "none", position: "absolute", left: "-9999px" }}
          >
            <label htmlFor="contact-website-field">Website</label>
            <input
              type="text"
              id="contact-website-field"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={formData.website}
              onChange={handleChange}
            />
          </div>

          {/* Server Error Alert Banner */}
          {serverErrorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger-muted p-4 text-sm text-danger"
            >
              {serverErrorMessage}
            </div>
          )}

          {/* Name & Email Side by Side on Tablet/Desktop */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Name Field */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-name" className="text-xs font-medium text-foreground/90 sm:text-sm">
                {dict?.nameLabel || (isFa ? "نام و نام خانوادگی" : "Full Name")}{" "}
                <span className="text-accent" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                type="text"
                id="contact-name"
                name="name"
                required
                disabled={status === "submitting"}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                placeholder={dict?.namePlaceholder || (isFa ? "مثال: علی رضایی" : "e.g. John Doe")}
                value={formData.name}
                onChange={handleChange}
                className="min-h-[44px] w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-foreground placeholder:text-text-muted transition-colors focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-50"
              />
              {fieldErrors.name && (
                <p id="name-error" className="text-xs text-danger" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            {/* Email Field */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="contact-email" className="text-xs font-medium text-foreground/90 sm:text-sm">
                {dict?.emailLabel || (isFa ? "آدرس ایمیل" : "Email Address")}{" "}
                <span className="text-accent" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                type="email"
                id="contact-email"
                name="email"
                required
                disabled={status === "submitting"}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                placeholder={dict?.emailPlaceholder || "you@example.com"}
                value={formData.email}
                onChange={handleChange}
                className="min-h-[44px] w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-foreground placeholder:text-text-muted transition-colors focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-50"
              />
              {fieldErrors.email && (
                <p id="email-error" className="text-xs text-danger" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>
          </div>

          {/* Subject Field (Optional) */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-subject" className="text-xs font-medium text-foreground/90 sm:text-sm">
              {dict?.subjectLabel || (isFa ? "موضوع پیام (اختیاری)" : "Subject (Optional)")}
            </label>
            <input
              type="text"
              id="contact-subject"
              name="subject"
              disabled={status === "submitting"}
              aria-invalid={Boolean(fieldErrors.subject)}
              aria-describedby={fieldErrors.subject ? "subject-error" : undefined}
              placeholder={
                dict?.subjectPlaceholder ||
                (isFa ? "مثال: همکاری در پروژه نرم‌افزاری" : "e.g. Collaboration Proposal")
              }
              value={formData.subject}
              onChange={handleChange}
              className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-foreground placeholder:text-muted transition-colors focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-50"
            />
            {fieldErrors.subject && (
              <p id="subject-error" className="text-xs text-danger" role="alert">
                {fieldErrors.subject}
              </p>
            )}
          </div>

          {/* Message Field */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-message" className="text-xs font-medium text-foreground/90 sm:text-sm">
              {dict?.messageLabel || (isFa ? "متن پیام" : "Message")}{" "}
              <span className="text-primary" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              id="contact-message"
              name="message"
              required
              rows={5}
              disabled={status === "submitting"}
              aria-invalid={Boolean(fieldErrors.message)}
              aria-describedby={fieldErrors.message ? "message-error" : undefined}
              placeholder={
                dict?.messagePlaceholder ||
                (isFa ? "شرح درخواست یا جزئیات پیام خود را اینجا بنویسید..." : "Write your message here...")
              }
              value={formData.message}
              onChange={handleChange}
              className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-sm text-foreground placeholder:text-muted transition-colors focus:border-border-focus focus:outline-none focus:ring-1 focus:ring-border-focus disabled:opacity-50 resize-y"
            />
            {fieldErrors.message && (
              <p id="message-error" className="text-xs text-danger" role="alert">
                {fieldErrors.message}
              </p>
            )}
          </div>

          {/* Privacy Notice */}
          <p className="text-xs text-muted/80 leading-relaxed">
            {dict?.privacyNotice ||
              (isFa
                ? "اطلاعات ارسالی صرفاً جهت پاسخگویی به پیام شما استفاده می‌شود و در اختیار اشخاص ثالث قرار نخواهد گرفت."
                : "Your contact details will only be used to respond to your inquiry and will never be shared.")}
          </p>

          {/* Submit Button */}
          <div className="pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={status === "submitting"}
              isLoading={status === "submitting"}
              className="min-h-[46px] w-full"
            >
              {! (status === "submitting") && (
                <svg
                  className="h-4 w-4 shrink-0 rtl:-scale-x-100"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                  />
                </svg>
              )}
              <span>
                {status === "submitting"
                  ? dict?.submittingButton || (isFa ? "در حال ارسال..." : "Sending...")
                  : dict?.submitButton || (isFa ? "ارسال پیام" : "Send Message")}
              </span>
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
