import { Geist, Geist_Mono } from "next/font/google";
import "@/app/globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: "مدیریت سیستم | Mohamad_MTJ",
  description: "پنل مدیریت سیستم پورتفولیو",
};

export default function AdminRootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-fa antialiased bg-surface text-foreground`}
      >
        <div id="admin-shell" className="min-h-screen">
          {children}
        </div>
      </body>
    </html>
  );
}
