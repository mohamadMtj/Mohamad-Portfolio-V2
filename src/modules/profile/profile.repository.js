import { prisma } from "../../lib/prisma.js";

/**
 * Read-only repository for public profile and social link queries.
 */
export const profileRepository = {
  /**
   * Fetches active social links associated with the primary portfolio profile.
   *
   * @returns {Promise<Array<{platform: string, url: string, icon: string|null, displayOrder: number}>>}
   */
  async findActiveSocialLinks() {
    const profile = await prisma.profile.findFirst({
      select: {
        id: true,
        socialLinks: {
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          select: {
            platform: true,
            url: true,
            icon: true,
            displayOrder: true,
          },
        },
      },
    });

    return profile?.socialLinks || [];
  },

  /**
   * Fetches public-safe profile summary for the requested locale.
   * Excludes internal database IDs and private fields.
   *
   * @param {"fa"|"en"} [locale="fa"]
   * @returns {Promise<{email: string|null, location: string|null, isAvailableForHire: boolean, fullName: string|null, title: string|null, bio: string|null}|null>}
   */
  async findPublicProfileSummary(locale = "fa") {
    const langCode = locale === "en" ? "en" : "fa";
    const profile = await prisma.profile.findFirst({
      select: {
        email: true,
        location: true,
        isAvailableForHire: true,
        translations: {
          where: {
            language: { code: langCode, isEnabled: true },
          },
          select: {
            fullName: true,
            title: true,
            bio: true,
          },
          take: 1,
        },
      },
    });

    if (!profile) return null;
    const t = profile.translations?.[0] || null;
    return {
      email: profile.email || null,
      location: profile.location || null,
      isAvailableForHire: Boolean(profile.isAvailableForHire),
      fullName: t?.fullName || null,
      title: t?.title || null,
      bio: t?.bio || null,
    };
  },
};

export default profileRepository;
