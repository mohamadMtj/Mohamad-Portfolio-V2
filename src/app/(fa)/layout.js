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
  title: "محمد متقی | پورتفولیو",
  description: "توسعه‌دهنده فول‌استک | علاقه‌مند به مهندسی هوش مصنوعی",
};

export default function PersianRootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-fa antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
