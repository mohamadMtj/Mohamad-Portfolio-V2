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
  title: "Mohamad_MTJ | Portfolio",
  description: "Full-Stack Developer | AI Engineering Enthusiast",
};

export default function EnglishRootLayout({ children }) {
  const dict = getDictionary("en");

  return (
    <html lang="en" dir="ltr" data-theme="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-en antialiased flex min-h-screen flex-col`}
      >
        <LocaleOverrideProvider defaultAlternateHref="/">
          <Header dict={dict} locale="en" alternateHref="/" />
          <div className="flex-1">{children}</div>
          <Footer dict={dict} locale="en" />
        </LocaleOverrideProvider>
      </body>
    </html>
  );
}
