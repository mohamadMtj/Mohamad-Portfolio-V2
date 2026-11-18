import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

/**
 * Call to Action (CTA) section for the Persian homepage (Server Component).
 *
 * @param {Object} props
 * @param {Object} props.dict - Persian locale dictionary
 */
export function CtaSection({ dict }) {
  const cta = dict?.home?.cta;

  return (
    <section className="border-t border-border/50 py-16 sm:py-24">
      <Container>
        <Card className="relative overflow-hidden border-border-strong bg-gradient-to-br from-surface to-surface-elevated p-8 sm:p-12 lg:p-16">
          <div className="flex max-w-2xl flex-col items-start gap-4">
            <Badge variant="accent">
              {cta?.eyebrow || "شروع همکاری"}
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
              {cta?.title}
            </h2>
            <p className="text-base leading-relaxed text-muted sm:text-lg">
              {cta?.description}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <Link href="/contact">
                <Button variant="primary" size="lg">
                  {cta?.primaryAction || "ارسال پیام"}
                </Button>
              </Link>
              <a href="mailto:mohamadmtj3781@gmail.com">
                <Button variant="outline" size="lg">
                  {cta?.secondaryAction || "ارسال ایمیل مستقیم"}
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
