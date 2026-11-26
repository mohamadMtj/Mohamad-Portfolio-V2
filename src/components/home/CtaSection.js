import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MotionFadeIn } from "@/components/motion";
import { buildGmailComposeUrl, sanitizePublicEmail } from "@/lib/email";

/**
 * Call to Action (CTA) section for the homepage (Server Component).
 * Features futuristic glass framing and illuminated actions.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {string} [props.locale="fa"] - Current locale ("fa" | "en")
 * @param {string|null} [props.email=null] - Public contact email from CMS profile
 */
export function CtaSection({ dict, locale = "fa", email = null }) {
  const cta = dict?.home?.cta;
  const isEn = locale === "en";
  const contactHref = isEn ? "/en/contact" : "/contact";
  const validEmail = sanitizePublicEmail(email);
  const gmailHref = buildGmailComposeUrl(validEmail);

  return (
    <section className="border-t border-border/60 py-16 sm:py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-tech-grid opacity-15 pointer-events-none -z-10" aria-hidden="true" />
      <Container>
        <MotionFadeIn duration={0.6}>
          <Card
            variant="glass"
            glow="violet"
            className="relative overflow-hidden border-border-strong bg-gradient-to-br from-surface-glass via-surface-elevated/70 to-surface-glass p-8 sm:p-12 lg:p-16 shadow-2xl"
          >
            <div className="flex max-w-2xl flex-col items-start gap-4">
              <Badge variant="glow">
                <span className="h-1.5 w-1.5 rounded-full bg-accent me-2 inline-block animate-pulse" aria-hidden="true" />
                <span>{cta?.eyebrow || (isEn ? "Let's Connect" : "شروع همکاری")}</span>
              </Badge>
              <h2 className="font-editorial text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
                {cta?.title}
              </h2>
              <p className="text-base leading-relaxed text-muted sm:text-lg">
                {cta?.description}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-4">
                <Link href={contactHref}>
                  <Button variant="glow" size="lg">
                    {cta?.primaryAction || (isEn ? "Send a Message" : "ارسال پیام")}
                  </Button>
                </Link>
                {gmailHref && (
                  <a
                    href={gmailHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={
                      isEn
                        ? `${cta?.secondaryAction || "Direct Email"} (${validEmail}) - opens Gmail Compose in a new tab`
                        : `${cta?.secondaryAction || "ارسال ایمیل مستقیم"} (${validEmail}) - باز شدن جیمیل در تب جدید`
                    }
                  >
                    <Button variant="outline" size="lg">
                      {cta?.secondaryAction || (isEn ? "Direct Email" : "ارسال ایمیل مستقیم")}
                    </Button>
                  </a>
                )}
              </div>
            </div>
          </Card>
        </MotionFadeIn>
      </Container>
    </section>
  );
}

export default CtaSection;
