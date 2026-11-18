import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata = {
  title: "تماس با من | محمد متقی",
  description:
    "راه‌های ارتباط مستقیم و فرم ارسال پیام برای گفت‌وگو پیرامون پروژه‌های نرم‌افزاری و همکاری فنی با محمد متقی.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "تماس با من | محمد متقی",
    description:
      "راه‌های ارتباط مستقیم و فرم ارسال پیام برای گفت‌وگو پیرامون پروژه‌های نرم‌افزاری و همکاری فنی با محمد متقی.",
    type: "website",
    url: "/contact",
  },
};

export default function PersianContactPage() {
  const dict = getDictionary("fa");
  const pageDict = dict?.contactPage;

  return (
    <main className="py-16 sm:py-24">
      <SetAlternateHref href="/en/contact" />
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
            <ContactInfo dict={pageDict} locale="fa" />
          </div>

          {/* Interactive Contact Form (7 cols on lg) */}
          <div className="lg:col-span-7">
            <ContactForm dict={pageDict} locale="fa" />
          </div>
        </div>
      </Container>
    </main>
  );
}
