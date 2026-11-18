import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { NavBar } from "@/components/common/NavBar";
import { MobileMenu } from "@/components/common/MobileMenu";

/**
 * Shared sticky public header with logo, desktop navigation, language switcher, and mobile menu.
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
      href: homeHref,
      label: dict?.nav?.home || (isFa ? "خانه" : "Home"),
    },
    {
      href: isFa ? "/projects" : "/en/projects",
      label: dict?.nav?.projects || (isFa ? "پروژه‌ها" : "Projects"),
    },
    {
      href: isFa ? "/skills" : "/en/skills",
      label: dict?.nav?.skills || (isFa ? "مهارت‌ها" : "Skills"),
    },
    {
      href: isFa ? "/experience" : "/en/experience",
      label: dict?.nav?.experience || (isFa ? "سوابق" : "Experience"),
    },
    {
      href: isFa ? "/contact" : "/en/contact",
      label: dict?.nav?.contact || (isFa ? "تماس" : "Contact"),
    },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Link
            href={homeHref}
            className="rounded-md px-1 py-0.5 text-lg font-bold tracking-tight text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Mohamad_MTJ
          </Link>
          <NavBar links={navLinks} />
        </div>

        <div className="flex items-center gap-3">
          <LanguageSwitcher currentLocale={locale} alternateHref={alternateHref} />
          <MobileMenu links={navLinks} locale={locale} />
        </div>
      </Container>
    </header>
  );
}

export default Header;
