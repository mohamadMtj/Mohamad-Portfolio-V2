import { Geist, Geist_Mono } from "next/font/google";
import "@/app/globals.css";
import { getDictionary } from "@/lib/locales";
import { Header } from "@/components/common/Header";
import { Footer } from "@/components/common/Footer";
import { AiAssistantWidget } from "@/components/ai/AiAssistantWidget";
import { LocaleOverrideProvider } from "@/context/LocaleOverrideContext";
import { ThemeProvider, THEME_INIT_SCRIPT } from "@/context/ThemeContext";
import { getPublicSocialLinks } from "@/modules/profile/profile.service";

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
  title: "محمد متاجی | پورتفولیو",
  description: "توسعه‌دهنده فول‌استک | علاقه‌مند به مهندسی هوش مصنوعی",
};

export default async function PersianRootLayout({ children }) {
  const dict = getDictionary("fa");
  const socialLinks = await getPublicSocialLinks();

  return (
    <html
      lang="fa"
      dir="rtl"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-fa antialiased flex min-h-screen flex-col">
        <ThemeProvider>
          <LocaleOverrideProvider defaultAlternateHref="/en">
            <Header dict={dict} locale="fa" alternateHref="/en" />
            <div className="flex-1">{children}</div>
            <Footer dict={dict} locale="fa" socialLinks={socialLinks} />
            <AiAssistantWidget locale="fa" />
          </LocaleOverrideProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
