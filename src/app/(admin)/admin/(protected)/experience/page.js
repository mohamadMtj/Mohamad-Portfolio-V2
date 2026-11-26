import { adminExperienceService } from "@/modules/experience/admin.experience.service.js";
import { ExperienceListClient } from "@/components/admin/experience/ExperienceListClient.js";

export const metadata = {
  title: "سوابق شغلی و تحصیلی | پیشخوان مدیریت",
  description: "مدیریت تجربیات کاری حرفه‌ای، مدارک تحصیلی و دستاوردها",
};

export default async function AdminExperiencePage() {
  const [experiencesResult, educationsResult] = await Promise.all([
    adminExperienceService.getExperiences(),
    adminExperienceService.getEducations(),
  ]);

  const experiences = experiencesResult.ok ? experiencesResult.data : [];
  const educations = educationsResult.ok ? educationsResult.data : [];

  return (
    <ExperienceListClient
      initialExperiences={experiences}
      initialEducations={educations}
    />
  );
}
