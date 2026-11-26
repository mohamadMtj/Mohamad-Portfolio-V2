import { Container } from "@/components/ui/Container";
import { SocialLinks } from "@/components/common/SocialLinks";

/**
 * Shared public footer component displaying brand text, site description, social links, and localized copyright.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 * @param {Array} [props.socialLinks] - Public social links from CMS
 */
export function Footer({ dict, locale = "fa", socialLinks }) {
  const siteDescription = dict?.siteDescription || "";
  const copyright = dict?.footer?.copyright || "";

  return (
    <footer className="w-full border-t border-border/70 bg-surface-glass/80 backdrop-blur-md pt-10 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-10 transition-colors">
      <Container className="flex flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="flex flex-col items-center gap-2 text-center sm:items-start sm:text-start">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span className="text-sm font-bold tracking-tight text-foreground font-mono">
              Mohamad_MTJ
            </span>
          </div>
          {siteDescription && (
            <p className="max-w-md text-xs leading-relaxed text-muted">
              {siteDescription}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 sm:items-end">
          <SocialLinks links={socialLinks} locale={locale} variant="footer" />
          {copyright && (
            <p className="text-xs text-muted text-center sm:text-end">
              {copyright}
            </p>
          )}
        </div>
      </Container>
    </footer>
  );
}

export default Footer;
