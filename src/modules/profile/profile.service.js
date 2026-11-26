import { profileRepository } from "./profile.repository.js";
import { sanitizePublicEmail } from "../../lib/email.js";

/**
 * Canonical official social profiles for Mohamad_MTJ.
 * Serves as deterministic defaults when CMS social_links records are not yet populated.
 */
export const OFFICIAL_SOCIAL_LINKS = [
  {
    platform: "github",
    labelEn: "GitHub",
    labelFa: "گیت‌هاب",
    handle: "mohamadMtj",
    url: "https://github.com/mohamadMtj",
  },
  {
    platform: "instagram",
    labelEn: "Instagram",
    labelFa: "اینستاگرام",
    handle: "@mohamad_.mtj",
    url: "https://www.instagram.com/mohamad_.mtj/",
  },
  {
    platform: "telegram",
    labelEn: "Telegram",
    labelFa: "تلگرام",
    handle: "@mohamad_mtj",
    url: "https://t.me/mohamad_mtj",
  },
];

/**
 * Validates that a URL uses a safe http/https protocol.
 *
 * @param {string} rawUrl
 * @returns {string|null}
 */
function sanitizeExternalUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves public social links by merging active CMS `SocialLink` records
 * with the canonical official links so all three platforms remain consistently available.
 *
 * @returns {Promise<Array<{platform: string, labelEn: string, labelFa: string, handle: string, url: string}>>}
 */
export async function getPublicSocialLinks() {
  let cmsLinks = [];

  try {
    cmsLinks = await profileRepository.findActiveSocialLinks();
  } catch (err) {
    console.error("[profile.service] Failed to read CMS socialLinks:", err?.message);
    return OFFICIAL_SOCIAL_LINKS;
  }

  if (!Array.isArray(cmsLinks) || cmsLinks.length === 0) {
    return OFFICIAL_SOCIAL_LINKS;
  }

  const cmsByPlatform = new Map();
  for (const item of cmsLinks) {
    const key = String(item?.platform || "").trim().toLowerCase();
    const safeUrl = sanitizeExternalUrl(item?.url);
    if (key && safeUrl && !cmsByPlatform.has(key)) {
      cmsByPlatform.set(key, safeUrl);
    }
  }

  return OFFICIAL_SOCIAL_LINKS.map((official) => ({
    ...official,
    url: cmsByPlatform.get(official.platform) || official.url,
  }));
}

/**
 * Resolves the public contact email dynamically from the CMS profile.
 * Returns null if missing or invalid (never hardcodes a fallback email).
 *
 * @returns {Promise<string|null>}
 */
export async function getPublicProfileEmail() {
  try {
    const profile = await profileRepository.findPublicProfileSummary("en");
    return sanitizePublicEmail(profile?.email);
  } catch (err) {
    console.error("[profile.service] Failed to read CMS profile email:", err?.message);
    return null;
  }
}
