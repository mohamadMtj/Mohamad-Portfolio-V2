"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState("idle"); // "idle" | "loading" | "error"
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    const errors = {};
    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      errors.username = "نام کاربری را وارد کنید";
    } else if (trimmedUsername.length > 64) {
      errors.username = "نام کاربری نمی‌تواند بیش از ۶۴ نویسه باشد";
    }

    if (!password) {
      errors.password = "رمز عبور را وارد کنید";
    } else if (password.length > 1024) {
      errors.password = "طول رمز عبور بیش از حد مجاز است";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: trimmedUsername,
          password,
        }),
      });

      if (res.ok) {
        // Successful login: redirect to protected admin dashboard
        window.location.href = "/admin";
        return;
      }

      if (res.status === 401) {
        setErrorMessage("نام کاربری یا رمز عبور نادرست است.");
      } else if (res.status === 413) {
        setErrorMessage("حجم درخواست بیش از حد مجاز است.");
      } else if (res.status === 503) {
        setErrorMessage("سیستم به طور موقت در حال پردازش حداکثر ظرفیت است. لطفاً چند لحظه دیگر تلاش کنید.");
      } else {
        setErrorMessage("خطایی در ورود به سیستم رخ داد. لطفاً مجدداً تلاش کنید.");
      }
      setStatus("error");
    } catch {
      setErrorMessage("امکان برقراری ارتباط با سرور وجود ندارد. وضعیت شبکه را بررسی کنید.");
      setStatus("error");
    }
  };

  return (
    <Card hover={false} className="w-full max-w-md p-8 border border-border bg-surface-elevated shadow-xl">
      <div className="mb-6 text-center">
        <h1 className="text-xl font-bold text-foreground">ورود به پنل مدیریت</h1>
        <p className="mt-2 text-xs text-muted">
          برای دسترسی به داشبورد و تنظیمات سیستم، اطلاعات کاربری خود را وارد کنید.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-6 rounded-md border border-red-500/20 bg-red-500/10 p-3.5 text-xs text-red-400"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label htmlFor="username" className="block text-xs font-medium text-foreground mb-1.5">
            نام کاربری
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoFocus
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (fieldErrors.username) {
                setFieldErrors((prev) => ({ ...prev, username: null }));
              }
            }}
            disabled={status === "loading"}
            maxLength={64}
            className={`w-full rounded-md border px-3.5 py-2.5 text-sm bg-surface text-foreground transition-colors focus:outline-none focus:ring-1 ${
              fieldErrors.username
                ? "border-red-500/50 focus:border-red-500 focus:ring-red-500/30"
                : "border-border focus:border-accent focus:ring-accent"
            }`}
            placeholder="نام کاربری سیستم"
            aria-invalid={Boolean(fieldErrors.username)}
            aria-describedby={fieldErrors.username ? "username-error" : undefined}
          />
          {fieldErrors.username && (
            <p id="username-error" className="mt-1 text-xs text-red-400">
              {fieldErrors.username}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-medium text-foreground mb-1.5">
            رمز عبور
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: null }));
              }
            }}
            disabled={status === "loading"}
            maxLength={1024}
            className={`w-full rounded-md border px-3.5 py-2.5 text-sm bg-surface text-foreground transition-colors focus:outline-none focus:ring-1 ${
              fieldErrors.password
                ? "border-red-500/50 focus:border-red-500 focus:ring-red-500/30"
                : "border-border focus:border-accent focus:ring-accent"
            }`}
            placeholder="••••••••"
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
          {fieldErrors.password && (
            <p id="password-error" className="mt-1 text-xs text-red-400">
              {fieldErrors.password}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={status === "loading"}
          className="w-full mt-2 justify-center py-2.5 text-sm font-semibold"
        >
          {status === "loading" ? "در حال اعتبارسنجی..." : "ورود به حساب"}
        </Button>
      </form>
    </Card>
  );
}
