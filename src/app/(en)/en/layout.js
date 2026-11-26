import { Geist, Geist_Mono, Cormorant_Garamond } from "next/font/google";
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

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata = {
  title: "Mohamad_MTJ | Portfolio",
  description: "Full-Stack Developer | AI Engineering Enthusiast",
};

export default async function EnglishRootLayout({ children }) {
  const dict = getDictionary("en");
  const socialLinks = await getPublicSocialLinks();

  return (
    <html
      lang="en"
      dir="ltr"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${cormorantGaramond.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-en antialiased flex min-h-screen flex-col">
        <ThemeProvider>
          <LocaleOverrideProvider defaultAlternateHref="/">
            <Header dict={dict} locale="en" alternateHref="/" />
            <div className="flex-1">{children}</div>
            <Footer dict={dict} locale="en" socialLinks={socialLinks} />
            <AiAssistantWidget locale="en" />
          </LocaleOverrideProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
