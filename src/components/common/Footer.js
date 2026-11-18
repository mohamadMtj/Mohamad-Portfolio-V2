import { Container } from "@/components/ui/Container";

/**
 * Shared public footer component displaying brand text, site description, and localized copyright.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale="fa"] - Current active locale
 */
export function Footer({ dict, locale = "fa" }) {
  const siteDescription = dict?.siteDescription || "";
  const copyright = dict?.footer?.copyright || "";

  return (
    <footer className="w-full border-t border-border bg-surface/50 py-10 transition-colors">
      <Container className="flex flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="flex flex-col items-center gap-2 text-center sm:items-start sm:text-start">
          <span className="text-base font-bold tracking-tight text-foreground">
            Mohamad_MTJ
          </span>
          {siteDescription && (
            <p className="max-w-md text-xs leading-relaxed text-muted">
              {siteDescription}
            </p>
          )}
        </div>

        {copyright && (
          <p className="text-xs text-muted text-center sm:text-end">
            {copyright}
          </p>
        )}
      </Container>
    </footer>
  );
}

export default Footer;
