# راهنمای توسعه در محیط ویندوز ۱۱: Mohamad_MTJ Portfolio V2 (DEVELOPMENT)

این سند مراحل راه‌اندازی، دستورات روزمره توسعه و نکات خاص محیط ویندوز ۱۱ را تشریح می‌کند.

---

## ۱. الزامات محیط محلی

- سیستم‌عامل: Windows 11
- شل: PowerShell 5.1 / cmd.exe
- نود جی‌اس: Node.js v24.21.0
- مدیریت پکیج: npm 11.19.0 (استفاده از `npm.cmd` برای دور زدن محدودیت اسکریپت‌های PowerShell)
- سرور پایگاه‌داده: PostgreSQL 18.7 (پورت 5432، سرویس فعال در ویندوز)

---

## ۲. راه‌اندازی اولیه متغیرهای محیطی

1. فایل `.env.example` را به `.env.local` و `.env` کپی کنید:
   ```cmd
   copy .env.example .env.local
   copy .env.example .env
   ```
2. در فایل‌های `.env` و `.env.local` مقدار `YOUR_PASSWORD` را با رمز عبور کاربر `postgres` در سیستم محلی خود جایگزین کنید:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/mohamad_portfolio_v2?schema=public"
   ```

> [!WARNING]
> هرگز رمز عبور محلی خود را در چت یا کنترل نسخه (Git) به اشتراک نگذارید. فایل‌های `.env` و `.env.local` در `.gitignore` مسدود شده‌اند.

---

## ۳. دستورات روزمره توسعه

| عملیات | دستور در خط فرمان ویندوز |
| :--- | :--- |
| **اجرای سرور توسعه** | `npm.cmd run dev` |
| **تست ساخت نهایی پروژه** | `npm.cmd run build` |
| **بررسی کدهای پروژه با لینتر** | `npm.cmd run lint` |
| **اعتبارسنجی اسکیمای پریزما** | `npx.cmd prisma validate` |
| **تولید کلاینت محلی پریزما** | `npx.cmd prisma generate` |
| **باز کردن محیط بصری Prisma Studio** | `npx.cmd prisma studio` |
| **ایجاد مایگریشن جدید (پس از تایید فاز ۱)** | `npx.cmd prisma migrate dev --name <نام_تغییر>` |

---

## ۴. کار با سرویس PostgreSQL در ویندوز

برای بررسی وضعیت یا استارت/استاپ سرویس PostgreSQL در PowerShell:
```powershell
# بررسی وضعیت سرویس
Get-Service -Name "postgresql*"

# شروع به کار سرویس (در صورت توقف)
Start-Service -Name "postgresql-x64-18"
```

ابزار `psql` در مسیر زیر در ویندوز نصب است:
`C:\Program Files\PostgreSQL\18\bin\psql.exe`

---

## ۵. قوانین اکید عدم دسترسی به پروژه قبلی

پروژه نسخه اول در مسیر:
`C:\Users\WEBTIME-PC\Desktop\Mohamad-Portfolio`
قرار دارد.
تمام دستورات، کدهای جدید و ویرایش‌ها صرفاً درون:
`C:\Users\WEBTIME-PC\Desktop\Mohamad-Portfolio-V2`
انجام می‌پذیرد و هیچ فایلی از پروژه قبلی خوانده، رونویسی یا کپی نخواهد شد.
