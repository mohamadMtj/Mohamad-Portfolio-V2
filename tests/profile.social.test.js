import assert from "node:assert/strict";
import test from "node:test";
import { profileRepository } from "../src/modules/profile/profile.repository.js";
import {
  getPublicProfileEmail,
  getPublicSocialLinks,
  OFFICIAL_SOCIAL_LINKS,
} from "../src/modules/profile/profile.service.js";
import { buildGmailComposeUrl, sanitizePublicEmail } from "../src/lib/email.js";

test("profile.service - returns official defaults when CMS socialLinks is empty", async () => {
  const original = profileRepository.findActiveSocialLinks;
  profileRepository.findActiveSocialLinks = async () => [];

  try {
    const links = await getPublicSocialLinks();
    assert.equal(links.length, 3);
    assert.deepEqual(
      links.map((l) => [l.platform, l.url]),
      [
        ["github", "https://github.com/mohamadMtj"],
        ["instagram", "https://www.instagram.com/mohamad_.mtj/"],
        ["telegram", "https://t.me/mohamad_mtj"],
      ]
    );
  } finally {
    profileRepository.findActiveSocialLinks = original;
  }
});

test("profile.service - overrides official URL when valid CMS record exists", async () => {
  const original = profileRepository.findActiveSocialLinks;
  profileRepository.findActiveSocialLinks = async () => [
    { platform: "GitHub", url: "https://github.com/customUser", displayOrder: 0 },
    { platform: "instagram", url: "javascript:alert(1)", displayOrder: 1 },
  ];

  try {
    const links = await getPublicSocialLinks();
    const byPlatform = new Map(links.map((l) => [l.platform, l.url]));
    assert.equal(byPlatform.get("github"), "https://github.com/customUser");
    assert.equal(
      byPlatform.get("instagram"),
      OFFICIAL_SOCIAL_LINKS.find((l) => l.platform === "instagram").url
    );
    assert.equal(byPlatform.get("telegram"), "https://t.me/mohamad_mtj");
  } finally {
    profileRepository.findActiveSocialLinks = original;
  }
});

test("profile.service - gracefully falls back to official defaults if repository throws", async () => {
  const original = profileRepository.findActiveSocialLinks;
  profileRepository.findActiveSocialLinks = async () => {
    throw new Error("DB offline");
  };

  try {
    const links = await getPublicSocialLinks();
    assert.equal(links.length, 3);
    assert.equal(links[0].url, "https://github.com/mohamadMtj");
  } finally {
    profileRepository.findActiveSocialLinks = original;
  }
});

test("email helper - builds properly encoded Gmail Compose URLs and rejects invalid/missing emails", () => {
  assert.equal(
    buildGmailComposeUrl("mohamadmtj3781@gmail.com"),
    "https://mail.google.com/mail/?view=cm&fs=1&to=mohamadmtj3781%40gmail.com"
  );
  assert.equal(
    buildGmailComposeUrl("  user+tag@example.com  "),
    "https://mail.google.com/mail/?view=cm&fs=1&to=user%2Btag%40example.com"
  );
  assert.equal(buildGmailComposeUrl(null), null);
  assert.equal(buildGmailComposeUrl(""), null);
  assert.equal(buildGmailComposeUrl("not-an-email"), null);
  assert.equal(sanitizePublicEmail("bad\r\n@example.com"), null);
});

test("profile.service - getPublicProfileEmail resolves CMS email dynamically and handles missing/errors", async () => {
  const original = profileRepository.findPublicProfileSummary;
  profileRepository.findPublicProfileSummary = async () => ({
    email: "cms-owner@example.com",
  });

  try {
    assert.equal(await getPublicProfileEmail(), "cms-owner@example.com");

    profileRepository.findPublicProfileSummary = async () => ({ email: null });
    assert.equal(await getPublicProfileEmail(), null);

    profileRepository.findPublicProfileSummary = async () => ({ email: "invalid-email" });
    assert.equal(await getPublicProfileEmail(), null);

    profileRepository.findPublicProfileSummary = async () => {
      throw new Error("DB offline");
    };
    assert.equal(await getPublicProfileEmail(), null);
  } finally {
    profileRepository.findPublicProfileSummary = original;
  }
});
