import { adminHeroService } from "@/modules/hero/hero.service.js";
import { HeroJobTitlesClient } from "@/components/admin/hero/HeroJobTitlesClient.js";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "تیترهای شغلی Hero | پیشخوان مدیریت",
  description: "مدیریت عنوان ثابت، لیست عناوین چرخشی دوزبانه و زمان‌بندی بخش Hero",
};

export default async function AdminHeroTitlesPage() {
  const result = await adminHeroService.getHeroJobTitles();
  const initialConfig = result.ok ? result.data : null;

  return <HeroJobTitlesClient initialConfig={initialConfig} />;
}
