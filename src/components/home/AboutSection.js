import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

/**
 * About section for the Persian homepage (Server Component).
 *
 * @param {Object} props
 * @param {Object} props.dict - Persian locale dictionary
 */
export function AboutSection({ dict }) {
  const about = dict?.home?.about;

  return (
    <section className="border-t border-border/50 py-16 sm:py-20">
      <Container className="flex flex-col gap-10">
        <SectionHeading
          eyebrow={about?.eyebrow}
          title={about?.title}
          description={about?.lead}
          align="start"
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="flex flex-col justify-between gap-6 p-8">
            <div className="space-y-4 text-sm leading-relaxed text-muted sm:text-base">
              <p>{about?.paragraph1}</p>
              <p>{about?.paragraph2}</p>
            </div>
            <div>
              <a
                href="https://github.com/mohamadMtj"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="md">
                  {about?.githubCta || "مشاهده مخازن گیت‌هاب"}
                </Button>
              </a>
            </div>
          </Card>

          <div className="flex flex-col gap-4">
            <Card className="p-6">
              <h3 className="text-base font-semibold text-foreground">
                معماری نرم‌افزار و مهندسی بک‌اند
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                طراحی ساختاریافته ماژولار مونولیت، مدل‌سازی رابطه‌ای در PostgreSQL و جداسازی دقیق لایه‌های سرویس و دسترسی به داده.
              </p>
            </Card>

            <Card className="p-6">
              <h3 className="text-base font-semibold text-foreground">
                توسعه مدرن فرانت‌اند
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                رندر کارآمد سمت سرور در Next.js App Router، رعایت دقیق استانداردهای دسترس‌پذیری، تایپوگرافی اصیل و پیاده‌سازی کامل RTL.
              </p>
            </Card>

            <Card className="p-6">
              <h3 className="text-base font-semibold text-foreground">
                مهندسی و تلفیق هوش مصنوعی
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                کاوش و ادغام مدل‌های زبانی بزرگ، ساخت ورک‌فلوهای خودکار و بهره‌گیری از ابزارهای هوش مصنوعی در حل چالش‌های فنی.
              </p>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default AboutSection;
