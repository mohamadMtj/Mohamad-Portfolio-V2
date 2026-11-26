import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { ContactForm } from "@/components/contact/ContactForm";
import { MotionFadeIn } from "@/components/motion";
import { getPublicProfileEmail, getPublicSocialLinks } from "@/modules/profile/profile.service";

export const metadata = {
  title: "تماس با من | محمد متاجی ",
  description:
    "راه‌های ارتباط مستقیم و فرم ارسال پیام برای گفت‌وگو پیرامون پروژه‌های نرم‌افزاری و همکاری فنی با محمد متاجی.",
  alternates: {
    canonical: "/contact",
  },
  openGraph: {
    title: "تماس با من | محمد متاجی",
    description:
      "راه‌های ارتباط مستقیم و فرم ارسال پیام برای گفت‌وگو پیرامون پروژه‌های نرم‌افزاری و همکاری فنی با محمد متاجی.",
    type: "website",
    url: "/contact",
  },
};

export default async function PersianContactPage() {
  const dict = getDictionary("fa");
  const pageDict = dict?.contactPage;
  const [socialLinks, publicEmail] = await Promise.all([
    getPublicSocialLinks(),
    getPublicProfileEmail(),
  ]);

  return (
    <main className="py-12 sm:py-16 lg:py-24 overflow-x-clip">
      <SetAlternateHref href="/en/contact" />
      <Container>
        {/* Minimal Split Contact: 40% Introduction / 60% Form */}
        <div className="grid grid-cols-1 gap-10 md:gap-12 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-16">
          <MotionFadeIn viewport={false} duration={0.45}>
            <ContactInfo dict={pageDict} locale="fa" socialLinks={socialLinks} email={publicEmail} />
          </MotionFadeIn>

          <MotionFadeIn viewport={false} delay={0.08} duration={0.45}>
            <ContactForm dict={pageDict} locale="fa" />
          </MotionFadeIn>
        </div>
      </Container>
    </main>
  );
}
