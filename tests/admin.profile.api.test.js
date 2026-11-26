import test from "node:test";
import assert from "node:assert/strict";
import { adminProfileService } from "../src/modules/profile/admin.profile.service.js";
import { adminMediaService } from "../src/modules/media/admin.media.service.js";
import { adminMediaRepository } from "../src/modules/media/admin.media.repository.js";

test("admin.profile.service - Profile Validation: email format and required Persian content", async () => {
  // 1. Invalid email
  const r1 = await adminProfileService.updateProfile(
    {
      email: "not-an-email",
      translations: [
        { languageCode: "fa", fullName: "محمد", title: "مهندس", bio: "درباره" },
      ],
    },
    { adminId: "admin_1" }
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.fieldErrors?.email, "EMAIL_INVALID");

  // 2. Missing Persian content
  const r2 = await adminProfileService.updateProfile(
    {
      email: "valid@dev.com",
      translations: [
        { languageCode: "en", fullName: "Mohamad", title: "Engineer", bio: "Bio" },
      ],
    },
    { adminId: "admin_1" }
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.fieldErrors?.fa_fullName, "PERSIAN_NAME_REQUIRED");
});

test("admin.media.service - Media Validation: MIME type, file size bounds", async () => {
  // 1. Unsupported MIME type (e.g. executable .exe)
  const r1 = await adminMediaService.createMedia(
    {
      fileName: "virus.exe",
      mimeType: "application/x-msdownload",
      fileSize: 1024,
      fileUrl: "/uploads/virus.exe",
    },
    { adminId: "admin_1" }
  );
  assert.equal(r1.ok, false);
  assert.equal(r1.fieldErrors?.mimeType, "INVALID_OR_UNSUPPORTED_MIME_TYPE");

  // 2. File size exceeds 10 MB
  const r2 = await adminMediaService.createMedia(
    {
      fileName: "huge.png",
      mimeType: "image/png",
      fileSize: 15 * 1024 * 1024, // 15 MB
      fileUrl: "/uploads/huge.png",
    },
    { adminId: "admin_1" }
  );
  assert.equal(r2.ok, false);
  assert.equal(r2.fieldErrors?.fileSize, "INVALID_FILE_SIZE");
});

test("admin.media.service - Media Deletion Safety: blocks deletion if referenced by content", async () => {
  const origFind = adminMediaRepository.findMediaById;
  const origCount = adminMediaRepository.countMediaReferences;

  adminMediaRepository.findMediaById = async () => ({ id: "media_in_use", fileName: "avatar.jpg" });
  adminMediaRepository.countMediaReferences = async () => ({
    total: 2,
    profileAvatars: 1,
    projectFeatured: 1,
    projectGallery: 0,
    experienceLogos: 0,
    educationLogos: 0,
  });

  try {
    const res = await adminMediaService.deleteMedia("media_in_use", { adminId: "admin_1" });
    assert.equal(res.ok, false);
    assert.equal(res.code, "MEDIA_IN_USE");
    assert.equal(res.details?.total, 2);
    assert.equal(res.details?.profileAvatars, 1);
    assert.equal(res.details?.projectFeatured, 1);
  } finally {
    adminMediaRepository.findMediaById = origFind;
    adminMediaRepository.countMediaReferences = origCount;
  }
});
