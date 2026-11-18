import { Geist, Geist_Mono } from "next/font/google";
import "@/app/globals.css";
import { getDictionary } from "@/lib/locales";
import { Header } from "@/components/common/Header";
import { Footer } from "@/components/common/Footer";
import { LocaleOverrideProvider } from "@/context/LocaleOverrideContext";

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
  title: "محمد متقی | پورتفولیو",
  description: "توسعه‌دهنده فول‌استک | علاقه‌مند به مهندسی هوش مصنوعی",
};

export default function PersianRootLayout({ children }) {
  const dict = getDictionary("fa");

  return (
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-fa antialiased flex min-h-screen flex-col`}
      >
        <LocaleOverrideProvider defaultAlternateHref="/en">
          <Header dict={dict} locale="fa" alternateHref="/en" />
          <div className="flex-1">{children}</div>
          <Footer dict={dict} locale="fa" />
        </LocaleOverrideProvider>
      </body>
    </html>
  );
}
