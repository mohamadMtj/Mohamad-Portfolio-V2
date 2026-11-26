import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PrismaClient } from "@prisma/client";

export const DEFAULT_FIXTURE_PATH = path.resolve(
  process.cwd(),
  "prisma",
  "fixtures",
  "portfolio-content.json"
);

const FORBIDDEN_TOP_LEVEL_KEYS = [
  "admins",
  "sessions",
  "loginAttempts",
  "contactMessages",
  "activityLogs",
  "notifications",
  "githubSettings",
  "siteSettings",
];

/**
 * Validates that a parsed portfolio fixture conforms to expected structure
 * and contains no disallowed credential/private collections.
 *
 * @param {any} fixture
 * @returns {{ valid: boolean, errors: Array<string> }}
 */
export function validatePortfolioFixture(fixture) {
  const errors = [];
  if (!fixture || typeof fixture !== "object" || Array.isArray(fixture)) {
    return { valid: false, errors: ["FIXTURE_MUST_BE_OBJECT"] };
  }

  for (const forbidden of FORBIDDEN_TOP_LEVEL_KEYS) {
    if (forbidden in fixture) {
      errors.push(`FORBIDDEN_COLLECTION_${forbidden}`);
    }
  }

  if (fixture.profile && typeof fixture.profile === "object" && "phone" in fixture.profile) {
    errors.push("FORBIDDEN_PROFILE_FIELD_phone");
  }

  const languageList = Array.isArray(fixture.languages) ? fixture.languages : [];
  const languageCodes = new Set(languageList.map((l) => l?.code).filter(Boolean));
  if (languageCodes.size === 0) {
    errors.push("MISSING_LANGUAGES");
  }
  const defaultLanguageCount = languageList.filter((l) => Boolean(l?.isDefault)).length;
  if (defaultLanguageCount > 1) {
    errors.push("MULTIPLE_DEFAULT_LANGUAGES");
  }

  const mediaUrls = new Set(
    (Array.isArray(fixture.mediaAssets) ? fixture.mediaAssets : [])
      .map((m) => m?.fileUrl)
      .filter(Boolean)
  );
  const categorySlugs = new Set(
    (Array.isArray(fixture.projectCategories) ? fixture.projectCategories : [])
      .map((c) => c?.slug)
      .filter(Boolean)
  );
  const techList = Array.isArray(fixture.technologies) ? fixture.technologies : [];
  const techSlugs = new Set();
  const techNames = new Set();
  for (const t of techList) {
    if (!t?.slug) errors.push("TECHNOLOGY_MISSING_SLUG");
    if (!t?.name) errors.push("TECHNOLOGY_MISSING_NAME");
    if (t?.slug) {
      if (techSlugs.has(t.slug)) errors.push(`DUPLICATE_TECHNOLOGY_SLUG_${t.slug}`);
      techSlugs.add(t.slug);
    }
    if (t?.name) {
      if (techNames.has(t.name)) errors.push(`DUPLICATE_TECHNOLOGY_NAME_${t.name}`);
      techNames.add(t.name);
    }
  }

  for (const proj of Array.isArray(fixture.projects) ? fixture.projects : []) {
    if (!proj?.slug) errors.push("PROJECT_MISSING_SLUG");
    if (proj?.categorySlug && !categorySlugs.has(proj.categorySlug)) {
      errors.push(`UNKNOWN_PROJECT_CATEGORY_${proj.categorySlug}`);
    }
    if (proj?.featuredImageFileUrl && !mediaUrls.has(proj.featuredImageFileUrl)) {
      errors.push(`UNKNOWN_MEDIA_ASSET_${proj.featuredImageFileUrl}`);
    }
    for (const t of Array.isArray(proj?.translations) ? proj.translations : []) {
      if (!languageCodes.has(t?.languageCode)) {
        errors.push(`UNKNOWN_LANGUAGE_${t?.languageCode}`);
      }
    }
    for (const pt of Array.isArray(proj?.technologies) ? proj.technologies : []) {
      if (!techSlugs.has(pt?.technologySlug)) {
        errors.push(`UNKNOWN_TECHNOLOGY_${pt?.technologySlug}`);
      }
    }
  }

  for (const sc of Array.isArray(fixture.skillCategories) ? fixture.skillCategories : []) {
    if (!sc?.slug) errors.push("SKILL_CATEGORY_MISSING_SLUG");
    for (const t of Array.isArray(sc?.translations) ? sc.translations : []) {
      if (!languageCodes.has(t?.languageCode)) {
        errors.push(`UNKNOWN_SKILL_CATEGORY_LANG_${t?.languageCode}`);
      }
    }
    for (const sk of Array.isArray(sc?.skills) ? sc.skills : []) {
      if (!sk?.name) errors.push("SKILL_MISSING_NAME");
      if (sk?.technologySlug && !techSlugs.has(sk.technologySlug)) {
        errors.push(`UNKNOWN_SKILL_TECHNOLOGY_${sk.technologySlug}`);
      }
    }
  }

  for (const exp of Array.isArray(fixture.experiences) ? fixture.experiences : []) {
    if (!exp?.company || !exp?.startDate) errors.push("EXPERIENCE_MISSING_KEY_FIELDS");
    for (const t of Array.isArray(exp?.translations) ? exp.translations : []) {
      if (!languageCodes.has(t?.languageCode)) {
        errors.push(`UNKNOWN_EXPERIENCE_LANG_${t?.languageCode}`);
      }
    }
  }

  for (const edu of Array.isArray(fixture.educations) ? fixture.educations : []) {
    if (!edu?.institution || !edu?.startDate) errors.push("EDUCATION_MISSING_KEY_FIELDS");
    for (const t of Array.isArray(edu?.translations) ? edu.translations : []) {
      if (!languageCodes.has(t?.languageCode)) {
        errors.push(`UNKNOWN_EDUCATION_LANG_${t?.languageCode}`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Idempotently imports sanitized public portfolio content into a Prisma database
 * inside a single transaction. Never creates or modifies Admin credentials, Sessions,
 * ActivityLogs, LoginAttempts, or ContactMessages.
 *
 * @param {import("@prisma/client").PrismaClient} prisma
 * @param {Object} fixture
 */
export async function importPortfolioFixture(prisma, fixture) {
  const check = validatePortfolioFixture(fixture);
  if (!check.valid) {
    throw new Error(`Invalid portfolio fixture: ${check.errors.join(", ")}`);
  }

  const runTx =
    typeof prisma?.$transaction === "function"
      ? (cb) => prisma.$transaction(cb)
      : (cb) => cb(prisma);

  return runTx(async (tx) => {
    const summary = {
      languages: 0,
      mediaAssets: 0,
      profile: 0,
      projectCategories: 0,
      technologies: 0,
      projects: 0,
      skillCategories: 0,
      skills: 0,
      experiences: 0,
      educations: 0,
    };

    // 1. Languages
    // Clear existing default language inside the transaction before upserting so the
    // PostgreSQL partial unique index ("Language_one_default_true") is never violated
    // in an intermediate step when another language previously held isDefault=true.
    const languageList = Array.isArray(fixture.languages) ? fixture.languages : [];
    const hasIntendedDefault = languageList.some((l) => Boolean(l?.isDefault));
    if (hasIntendedDefault) {
      await tx.language.updateMany({
        where: { isDefault: true },
        data: { isDefault: false },
      });
    }

    const languageByCode = new Map();
    for (const lang of languageList) {
      const savedLang = await tx.language.upsert({
        where: { code: lang.code },
        update: {
          name: lang.name,
          nativeName: lang.nativeName,
          direction: lang.direction,
          isDefault: Boolean(lang.isDefault),
          isEnabled: Boolean(lang.isEnabled),
          displayOrder: lang.displayOrder ?? 0,
        },
        create: {
          code: lang.code,
          name: lang.name,
          nativeName: lang.nativeName,
          direction: lang.direction,
          isDefault: Boolean(lang.isDefault),
          isEnabled: Boolean(lang.isEnabled),
          displayOrder: lang.displayOrder ?? 0,
        },
      });
      languageByCode.set(lang.code, savedLang.id);
      summary.languages += 1;
    }

    // 2. MediaAssets (upsert idempotently by fileUrl)
    const mediaByUrl = new Map();
    for (const asset of fixture.mediaAssets || []) {
      const existing = await tx.mediaAsset.findFirst({
        where: { fileUrl: asset.fileUrl },
      });
      const savedMedia = existing
        ? await tx.mediaAsset.update({
            where: { id: existing.id },
            data: {
              fileName: asset.fileName,
              originalName: asset.originalName,
              mimeType: asset.mimeType,
              fileSize: asset.fileSize,
              altText: asset.altText || null,
            },
          })
        : await tx.mediaAsset.create({
            data: {
              fileName: asset.fileName,
              originalName: asset.originalName,
              mimeType: asset.mimeType,
              fileSize: asset.fileSize,
              fileUrl: asset.fileUrl,
              altText: asset.altText || null,
            },
          });
      mediaByUrl.set(asset.fileUrl, savedMedia.id);
      summary.mediaAssets += 1;
    }

    // 3. Project Categories & Translations
    const categoryBySlug = new Map();
    for (const cat of fixture.projectCategories || []) {
      const savedCat = await tx.projectCategory.upsert({
        where: { slug: cat.slug },
        update: { displayOrder: cat.displayOrder ?? 0 },
        create: { slug: cat.slug, displayOrder: cat.displayOrder ?? 0 },
      });
      categoryBySlug.set(cat.slug, savedCat.id);
      summary.projectCategories += 1;

      for (const t of cat.translations || []) {
        const languageId = languageByCode.get(t.languageCode);
        if (!languageId) continue;
        await tx.projectCategoryTranslation.upsert({
          where: {
            categoryId_languageId: { categoryId: savedCat.id, languageId },
          },
          update: {
            name: t.name,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
          create: {
            categoryId: savedCat.id,
            languageId,
            name: t.name,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
        });
      }
    }

    // 4. Technologies (slug and name are both @unique; detect name collision safely)
    const techBySlug = new Map();
    for (const tech of fixture.technologies || []) {
      const [existingBySlug, existingByName] = await Promise.all([
        tx.technology.findUnique({ where: { slug: tech.slug } }),
        tx.technology.findUnique({ where: { name: tech.name } }),
      ]);

      if (existingByName && (!existingBySlug || existingByName.id !== existingBySlug.id)) {
        throw new Error(
          `TECHNOLOGY_NAME_CONFLICT: Technology name "${tech.name}" already exists under slug "${existingByName.slug}" (expected "${tech.slug}"). Unrelated record was not overwritten.`
        );
      }

      const savedTech = existingBySlug
        ? await tx.technology.update({
            where: { id: existingBySlug.id },
            data: {
              name: tech.name,
              icon: tech.icon || null,
              category: tech.category || null,
            },
          })
        : await tx.technology.create({
            data: {
              name: tech.name,
              slug: tech.slug,
              icon: tech.icon || null,
              category: tech.category || null,
            },
          });
      techBySlug.set(tech.slug, savedTech.id);
      summary.technologies += 1;
    }

    // 5. Public Profile, Translations & Social Links
    if (fixture.profile) {
      const prof = fixture.profile;
      const avatarAssetId = prof.avatarFileUrl ? mediaByUrl.get(prof.avatarFileUrl) || null : null;
      const profileData = {
        email: prof.email || null,
        avatarAssetId,
        avatarUrl: prof.avatarUrl || null,
        location: prof.location || null,
        isAvailableForHire: Boolean(prof.isAvailableForHire),
      };

      const existingProfile = await tx.profile.findFirst();
      const savedProfile = existingProfile
        ? await tx.profile.update({ where: { id: existingProfile.id }, data: profileData })
        : await tx.profile.create({ data: profileData });
      summary.profile = 1;

      for (const t of prof.translations || []) {
        const languageId = languageByCode.get(t.languageCode);
        if (!languageId) continue;
        await tx.profileTranslation.upsert({
          where: {
            profileId_languageId: { profileId: savedProfile.id, languageId },
          },
          update: {
            fullName: t.fullName,
            title: t.title,
            bio: t.bio,
            aboutMarkdown: t.aboutMarkdown || null,
          },
          create: {
            profileId: savedProfile.id,
            languageId,
            fullName: t.fullName,
            title: t.title,
            bio: t.bio,
            aboutMarkdown: t.aboutMarkdown || null,
          },
        });
      }

      for (const sl of prof.socialLinks || []) {
        const existingLink = await tx.socialLink.findFirst({
          where: {
            profileId: savedProfile.id,
            platform: sl.platform,
            url: sl.url,
          },
        });
        if (existingLink) {
          await tx.socialLink.update({
            where: { id: existingLink.id },
            data: {
              icon: sl.icon || null,
              displayOrder: sl.displayOrder ?? 0,
              isActive: Boolean(sl.isActive),
            },
          });
        } else {
          await tx.socialLink.create({
            data: {
              profileId: savedProfile.id,
              platform: sl.platform,
              url: sl.url,
              icon: sl.icon || null,
              displayOrder: sl.displayOrder ?? 0,
              isActive: Boolean(sl.isActive),
            },
          });
        }
      }
    }

    // 6. Projects, Translations, Technologies & Images
    for (const proj of fixture.projects || []) {
      const categoryId = proj.categorySlug ? categoryBySlug.get(proj.categorySlug) || null : null;
      const featuredImageAssetId = proj.featuredImageFileUrl
        ? mediaByUrl.get(proj.featuredImageFileUrl) || null
        : null;

      const projectData = {
        categoryId,
        featuredImageAssetId,
        featuredImageUrl: proj.featuredImageUrl || null,
        demoUrl: proj.demoUrl || null,
        githubUrl: proj.githubUrl || null,
        isFeatured: Boolean(proj.isFeatured),
        displayOrder: proj.displayOrder ?? 0,
        startDate: proj.startDate ? new Date(proj.startDate) : null,
        endDate: proj.endDate ? new Date(proj.endDate) : null,
      };

      const savedProj = await tx.project.upsert({
        where: { slug: proj.slug },
        update: projectData,
        create: { slug: proj.slug, ...projectData },
      });
      summary.projects += 1;

      for (const t of proj.translations || []) {
        const languageId = languageByCode.get(t.languageCode);
        if (!languageId) continue;
        await tx.projectTranslation.upsert({
          where: {
            projectId_languageId: { projectId: savedProj.id, languageId },
          },
          update: {
            title: t.title,
            shortDescription: t.shortDescription,
            fullContent: t.fullContent || null,
            status: t.status || "DRAFT",
          },
          create: {
            projectId: savedProj.id,
            languageId,
            title: t.title,
            shortDescription: t.shortDescription,
            fullContent: t.fullContent || null,
            status: t.status || "DRAFT",
          },
        });
      }

      for (const pt of proj.technologies || []) {
        const technologyId = techBySlug.get(pt.technologySlug);
        if (!technologyId) continue;
        await tx.projectTechnology.upsert({
          where: {
            projectId_technologyId: { projectId: savedProj.id, technologyId },
          },
          update: { displayOrder: pt.displayOrder ?? 0 },
          create: {
            projectId: savedProj.id,
            technologyId,
            displayOrder: pt.displayOrder ?? 0,
          },
        });
      }

      for (const img of proj.images || []) {
        const mediaAssetId = img.mediaAssetFileUrl
          ? mediaByUrl.get(img.mediaAssetFileUrl) || null
          : null;
        const existingImg = await tx.projectImage.findFirst({
          where: {
            projectId: savedProj.id,
            mediaAssetId,
            imageUrl: img.imageUrl || null,
          },
        });
        if (existingImg) {
          await tx.projectImage.update({
            where: { id: existingImg.id },
            data: {
              caption: img.caption || null,
              displayOrder: img.displayOrder ?? 0,
            },
          });
        } else {
          await tx.projectImage.create({
            data: {
              projectId: savedProj.id,
              mediaAssetId,
              imageUrl: img.imageUrl || null,
              caption: img.caption || null,
              displayOrder: img.displayOrder ?? 0,
            },
          });
        }
      }
    }

    // 7. Skill Categories & Skills
    for (const sc of fixture.skillCategories || []) {
      const savedCat = await tx.skillCategory.upsert({
        where: { slug: sc.slug },
        update: { displayOrder: sc.displayOrder ?? 0 },
        create: { slug: sc.slug, displayOrder: sc.displayOrder ?? 0 },
      });
      summary.skillCategories += 1;

      for (const t of sc.translations || []) {
        const languageId = languageByCode.get(t.languageCode);
        if (!languageId) continue;
        await tx.skillCategoryTranslation.upsert({
          where: {
            categoryId_languageId: { categoryId: savedCat.id, languageId },
          },
          update: {
            name: t.name,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
          create: {
            categoryId: savedCat.id,
            languageId,
            name: t.name,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
        });
      }

      for (const sk of sc.skills || []) {
        const technologyId = sk.technologySlug ? techBySlug.get(sk.technologySlug) || null : null;
        await tx.skill.upsert({
          where: {
            categoryId_name: { categoryId: savedCat.id, name: sk.name },
          },
          update: {
            technologyId,
            proficiency: sk.proficiency ?? null,
            icon: sk.icon || null,
            isFeatured: Boolean(sk.isFeatured),
            displayOrder: sk.displayOrder ?? 0,
          },
          create: {
            categoryId: savedCat.id,
            name: sk.name,
            technologyId,
            proficiency: sk.proficiency ?? null,
            icon: sk.icon || null,
            isFeatured: Boolean(sk.isFeatured),
            displayOrder: sk.displayOrder ?? 0,
          },
        });
        summary.skills += 1;
      }
    }

    // 8. Experiences & Translations
    for (const exp of fixture.experiences || []) {
      const startDate = new Date(exp.startDate);
      const logoAssetId = exp.logoFileUrl ? mediaByUrl.get(exp.logoFileUrl) || null : null;
      const expData = {
        company: exp.company,
        companyUrl: exp.companyUrl || null,
        logoAssetId,
        logoUrl: exp.logoUrl || null,
        employmentType: exp.employmentType || null,
        startDate,
        endDate: exp.endDate ? new Date(exp.endDate) : null,
        isCurrent: Boolean(exp.isCurrent),
        displayOrder: exp.displayOrder ?? 0,
      };

      const existingExp = await tx.experience.findFirst({
        where: { company: exp.company, startDate },
      });
      const savedExp = existingExp
        ? await tx.experience.update({ where: { id: existingExp.id }, data: expData })
        : await tx.experience.create({ data: expData });
      summary.experiences += 1;

      for (const t of exp.translations || []) {
        const languageId = languageByCode.get(t.languageCode);
        if (!languageId) continue;
        await tx.experienceTranslation.upsert({
          where: {
            experienceId_languageId: { experienceId: savedExp.id, languageId },
          },
          update: {
            position: t.position,
            location: t.location || null,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
          create: {
            experienceId: savedExp.id,
            languageId,
            position: t.position,
            location: t.location || null,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
        });
      }
    }

    // 9. Educations & Translations
    for (const edu of fixture.educations || []) {
      const startDate = new Date(edu.startDate);
      const logoAssetId = edu.logoFileUrl ? mediaByUrl.get(edu.logoFileUrl) || null : null;
      const eduData = {
        institution: edu.institution,
        logoAssetId,
        logoUrl: edu.logoUrl || null,
        startDate,
        endDate: edu.endDate ? new Date(edu.endDate) : null,
        isCurrent: Boolean(edu.isCurrent),
        displayOrder: edu.displayOrder ?? 0,
      };

      const existingEdu = await tx.education.findFirst({
        where: { institution: edu.institution, startDate },
      });
      const savedEdu = existingEdu
        ? await tx.education.update({ where: { id: existingEdu.id }, data: eduData })
        : await tx.education.create({ data: eduData });
      summary.educations += 1;

      for (const t of edu.translations || []) {
        const languageId = languageByCode.get(t.languageCode);
        if (!languageId) continue;
        await tx.educationTranslation.upsert({
          where: {
            educationId_languageId: { educationId: savedEdu.id, languageId },
          },
          update: {
            degree: t.degree,
            fieldOfStudy: t.fieldOfStudy,
            grade: t.grade || null,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
          create: {
            educationId: savedEdu.id,
            languageId,
            degree: t.degree,
            fieldOfStudy: t.fieldOfStudy,
            grade: t.grade || null,
            description: t.description || null,
            status: t.status || "DRAFT",
          },
        });
      }
    }

    return summary;
  });
}

async function main() {
  if (typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile();
    } catch {
      // Optional .env file
    }
  }

  const fixtureArg = process.argv.find((arg) => arg.startsWith("--fixture="));
  const fixturePath = fixtureArg
    ? path.resolve(process.cwd(), fixtureArg.slice("--fixture=".length))
    : DEFAULT_FIXTURE_PATH;

  const raw = await fs.readFile(fixturePath, "utf8");
  const fixture = JSON.parse(raw);

  const prisma = new PrismaClient();
  try {
    const summary = await importPortfolioFixture(prisma, fixture);
    console.log("[import-portfolio] Import completed idempotently:", JSON.stringify(summary));
  } finally {
    await prisma.$disconnect();
  }
}

const isEntrypoint =
  Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  main().catch((err) => {
    console.error("[import-portfolio] Import failed:", err?.message);
    process.exit(1);
  });
}
