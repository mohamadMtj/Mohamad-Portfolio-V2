import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { NavBar } from "@/components/common/NavBar";
import { MobileBottomNav } from "@/components/common/MobileBottomNav";
import { ThemeToggle } from "@/components/common/ThemeToggle";

/**
 * Shared sticky public header with logo, desktop navigation, language switcher,
 * and fixed floating mobile bottom navigation pill.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 * @param {string} [props.alternateHref="/"] - Destination URL for the alternate locale
 */
export function Header({ dict, locale = "fa", alternateHref = "/" }) {
  const isFa = locale === "fa";
  const homeHref = isFa ? "/" : "/en";

  const navLinks = [
    {
      key: "home",
      href: homeHref,
      label: dict?.nav?.home || (isFa ? "خانه" : "Home"),
    },
    {
      key: "projects",
      href: isFa ? "/projects" : "/en/projects",
      label: dict?.nav?.projects || (isFa ? "پروژه‌ها" : "Projects"),
    },
    {
      key: "skills",
      href: isFa ? "/skills" : "/en/skills",
      label: dict?.nav?.skills || (isFa ? "مهارت‌ها" : "Skills"),
    },
    {
      key: "experience",
      href: isFa ? "/experience" : "/en/experience",
      label: dict?.nav?.experience || (isFa ? "سوابق" : "Experience"),
    },
    {
      key: "contact",
      href: isFa ? "/contact" : "/en/contact",
      label: dict?.nav?.contact || (isFa ? "تماس" : "Contact"),
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/85 backdrop-blur-md transition-colors">
        <Container className="flex h-16 items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
          <Link
            href={homeHref}
            className="group inline-flex items-center gap-2 md:justify-self-start rounded-md px-1 py-0.5 text-base font-bold tracking-tight text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus font-mono"
          >
            <span className="h-2 w-2 rounded-full bg-accent transition-all group-hover:shadow-[var(--glow-accent)]" aria-hidden="true" />
            <span>Mohamad_MTJ</span>
          </Link>

          <NavBar links={navLinks} className="md:justify-self-center" />

          <div className="flex items-center gap-2.5 md:justify-self-end">
            <ThemeToggle locale={locale} variant="desktop" className="hidden md:inline-flex" />
            <LanguageSwitcher currentLocale={locale} alternateHref={alternateHref} />
          </div>
        </Container>
      </header>

      {/* Fixed Floating Bottom Navigation Bar for Mobile */}
      <MobileBottomNav links={navLinks} locale={locale} />
    </>
  );
}

export default Header;
