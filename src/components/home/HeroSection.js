import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

/**
 * Hero section for the Persian homepage (Server Component).
 *
 * @param {Object} props
 * @param {Object} props.dict - Persian locale dictionary
 */
export function HeroSection({ dict }) {
  const hero = dict?.home?.hero;

  return (
    <section className="relative overflow-hidden py-16 sm:py-24 lg:py-28">
      <Container className="flex flex-col items-start gap-8">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="primary">
            {hero?.eyebrow || "پورتفولیو تخصصی"}
          </Badge>
        </div>

        <div className="flex max-w-3xl flex-col gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            {hero?.title || "محمد متقی"}
          </h1>
          <p className="text-xl font-medium text-accent sm:text-2xl">
            {hero?.subtitle || "توسعه‌دهنده فول‌استک | علاقه‌مند به مهندسی هوش مصنوعی"}
          </p>
          <p className="max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
            {hero?.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link href="/projects">
            <Button variant="primary" size="lg">
              {hero?.primaryCta || "مشاهده پروژه‌ها"}
            </Button>
          </Link>
          <Link href="/contact">
            <Button variant="outline" size="lg">
              {hero?.secondaryCta || "ارتباط و همکاری"}
            </Button>
          </Link>
        </div>
      </Container>
    </section>
  );
}

export default HeroSection;
