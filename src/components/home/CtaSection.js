import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

/**
 * Call to Action (CTA) section for the homepage (Server Component).
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {string} [props.locale="fa"] - Current locale ("fa" | "en")
 */
export function CtaSection({ dict, locale = "fa" }) {
  const cta = dict?.home?.cta;
  const contactHref = locale === "en" ? "/en/contact" : "/contact";

  return (
    <section className="border-t border-border/50 py-16 sm:py-24">
      <Container>
        <Card className="relative overflow-hidden border-border-strong bg-gradient-to-br from-surface to-surface-elevated p-8 sm:p-12 lg:p-16">
          <div className="flex max-w-2xl flex-col items-start gap-4">
            <Badge variant="accent">
              {cta?.eyebrow || (locale === "en" ? "Let's Connect" : "شروع همکاری")}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              {cta?.title}
            </h2>
            <p className="text-base leading-relaxed text-muted sm:text-lg">
              {cta?.description}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <Link href={contactHref}>
                <Button variant="primary" size="lg">
                  {cta?.primaryAction || (locale === "en" ? "Send a Message" : "ارسال پیام")}
                </Button>
              </Link>
              <a href="mailto:mohamadmtj3781@gmail.com">
                <Button variant="outline" size="lg">
                  {cta?.secondaryAction || (locale === "en" ? "Direct Email" : "ارسال ایمیل مستقیم")}
                </Button>
              </a>
            </div>
          </div>
        </Card>
      </Container>
    </section>
  );
}

export default CtaSection;
