import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata = {
  title: "Contact Me | Mohamad Motaghi",
  description:
    "Direct contact channels and message form for software engineering inquiries, system architecture, and technical collaboration with Mohamad Motaghi.",
  alternates: {
    canonical: "/en/contact",
  },
  openGraph: {
    title: "Contact Me | Mohamad Motaghi",
    description:
      "Direct contact channels and message form for software engineering inquiries, system architecture, and technical collaboration with Mohamad Motaghi.",
    type: "website",
    url: "/en/contact",
  },
};

export default function EnglishContactPage() {
  const dict = getDictionary("en");
  const pageDict = dict?.contactPage;

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/contact" />
      <Container className="flex flex-col gap-12 sm:gap-16">
        {/* Main Heading (h1) */}
        <SectionHeading
          as="h1"
          eyebrow={pageDict?.eyebrow}
          title={pageDict?.title}
          description={pageDict?.description}
          align="start"
        />

        {/* Two-Column Responsive Layout */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12 items-start">
          {/* Direct Channels (5 cols on lg) */}
          <div className="lg:col-span-5">
            <ContactInfo dict={pageDict} locale="en" />
          </div>

          {/* Interactive Contact Form (7 cols on lg) */}
          <div className="lg:col-span-7">
            <ContactForm dict={pageDict} locale="en" />
          </div>
        </div>
      </Container>
    </main>
  );
}
