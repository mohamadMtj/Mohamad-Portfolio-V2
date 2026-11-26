import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { SetAlternateHref } from "@/components/common/SetAlternateHref";
import { ContactInfo } from "@/components/contact/ContactInfo";
import { ContactForm } from "@/components/contact/ContactForm";
import { MotionFadeIn } from "@/components/motion";
import { getPublicProfileEmail, getPublicSocialLinks } from "@/modules/profile/profile.service";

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

export default async function EnglishContactPage() {
  const dict = getDictionary("en");
  const pageDict = dict?.contactPage;
  const [socialLinks, publicEmail] = await Promise.all([
    getPublicSocialLinks(),
    getPublicProfileEmail(),
  ]);

  return (
    <main className="py-12 sm:py-16 lg:py-24 overflow-x-clip">
      <SetAlternateHref href="/contact" />
      <Container>
        {/* Minimal Split Contact: 40% Introduction / 60% Form */}
        <div className="grid grid-cols-1 gap-10 md:gap-12 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-16">
          <MotionFadeIn viewport={false} duration={0.45}>
            <ContactInfo dict={pageDict} locale="en" socialLinks={socialLinks} email={publicEmail} />
          </MotionFadeIn>

          <MotionFadeIn viewport={false} delay={0.08} duration={0.45}>
            <ContactForm dict={pageDict} locale="en" />
          </MotionFadeIn>
        </div>
      </Container>
    </main>
  );
}
