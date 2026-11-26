import { adminProfileService } from "@/modules/profile/admin.profile.service.js";
import { ProfileClient } from "@/components/admin/profile/ProfileClient.js";

export const metadata = {
  title: "پروفایل و هویت | پیشخوان مدیریت",
  description: "مدیریت اطلاعات هویتی، متن‌های معرفی و پیوندهای شبکه‌های اجتماعی",
};

export default async function AdminProfilePage() {
  const result = await adminProfileService.getProfile();
  const profile = result.ok ? result.data : null;

  return <ProfileClient initialProfile={profile} />;
}
