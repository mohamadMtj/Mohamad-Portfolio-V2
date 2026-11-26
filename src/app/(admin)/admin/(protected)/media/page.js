import { adminMediaService } from "@/modules/media/admin.media.service.js";
import { MediaListClient } from "@/components/admin/media/MediaListClient.js";

export const metadata = {
  title: "کتابخانه رسانه‌ها | پیشخوان مدیریت",
  description: "مدیریت فایل‌ها، تصاویر پروژه‌ها، اسناد و رسانه‌ها",
};

export default async function AdminMediaPage() {
  const result = await adminMediaService.getMedia({ page: 1, limit: 20 });
  const mediaData = result.ok ? result.data : { media: [], total: 0, totalPages: 1, page: 1 };

  return <MediaListClient initialData={mediaData} />;
}
