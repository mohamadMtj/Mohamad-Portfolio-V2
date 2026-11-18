import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Badge } from "@/components/ui/Badge";

export default function EnglishHomePage() {
  const dict = getDictionary("en");

  return (
    <main className="py-16">
      <Container className="flex flex-col gap-8">
        <section className="py-12">
          <div className="mb-4">
            <Badge variant="primary">English Shell (LTR)</Badge>
          </div>
          <SectionHeading
            eyebrow="Phase 2.3 Architecture"
            title={dict.siteTitle}
            description={dict.siteDescription}
            align="start"
          />
        </section>
      </Container>
    </main>
  );
}
