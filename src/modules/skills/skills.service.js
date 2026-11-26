import {
  isLanguageEnabled,
  findPublishedSkillCategoriesWithSkills,
  findPublicTechnologies,
} from "./skills.repository.js";

/**
 * Skills Service (Business Logic Layer - Server Only)
 * Enforces business rules, locale validation, icon precedence,
 * and public DTO normalization.
 */

/**
 * Normalizes proficiency value into a safe integer between 0 and 100, or null.
 *
 * @param {any} rawProficiency
 * @returns {number|null}
 */
export function normalizeProficiency(rawProficiency) {
  if (
    typeof rawProficiency === "number" &&
    Number.isInteger(rawProficiency) &&
    rawProficiency >= 0 &&
    rawProficiency <= 100
  ) {
    return rawProficiency;
  }
  return null;
}

/**
 * Resolves icon identifier with precedence:
 * Skill.icon -> Technology.icon -> null.
 *
 * @param {string|null} skillIcon
 * @param {string|null} technologyIcon
 * @returns {string|null}
 */
export function resolveSkillIcon(skillIcon, technologyIcon) {
  if (typeof skillIcon === "string" && skillIcon.trim()) {
    return skillIcon.trim();
  }
  if (typeof technologyIcon === "string" && technologyIcon.trim()) {
    return technologyIcon.trim();
  }
  return null;
}

/**
 * Retrieves the published skills catalog for the requested locale,
 * returning a normalized public DTO.
 *
 * @param {string} locale - Active language code ("fa" | "en")
 * @returns {Promise<{categories: Array<Object>, totalSkills: number}>}
 */
export async function getSkillsCatalog(locale) {
  if (!locale || (locale !== "fa" && locale !== "en")) {
    return { categories: [], totalSkills: 0 };
  }

  // Verify that the requested locale is enabled in the database
  const localeActive = await isLanguageEnabled(locale);
  if (!localeActive) {
    return { categories: [], totalSkills: 0 };
  }

  // Fetch raw categories and skills from the repository
  const rawCategories = await findPublishedSkillCategoriesWithSkills(locale);
  if (!rawCategories || rawCategories.length === 0) {
    return { categories: [], totalSkills: 0 };
  }

  // Normalize into public DTO
  const categories = rawCategories
    .map((category) => {
      const translation = category.translations?.[0];
      if (!translation) return null;

      const rawSkills = category.skills || [];
      const skills = rawSkills
        .map((skill) => {
          if (!skill.name) return null;

          return {
            name: skill.name,
            proficiency: normalizeProficiency(skill.proficiency),
            icon: resolveSkillIcon(skill.icon, skill.technology?.icon),
            isFeatured: Boolean(skill.isFeatured),
            technology: skill.technology
              ? {
                  name: skill.technology.name,
                  slug: skill.technology.slug,
                  icon: skill.technology.icon || null,
                }
              : null,
          };
        })
        .filter(Boolean);

      // Omit categories that have no visible skills
      if (skills.length === 0) return null;

      return {
        slug: category.slug,
        name: translation.name,
        description: translation.description || null,
        skills,
      };
    })
    .filter(Boolean);

  const totalSkills = categories.reduce(
    (sum, cat) => sum + cat.skills.length,
    0
  );

  return {
    categories,
    totalSkills,
  };
}

/**
 * Retrieves normalized public Technology records from the CMS.
 *
 * @returns {Promise<Array<{name: string, slug: string, icon: string|null, category: string|null}>>}
 */
export async function getPublicTechnologies() {
  try {
    const rows = await findPublicTechnologies();
    if (!Array.isArray(rows) || rows.length === 0) return [];
    return rows
      .filter((t) => typeof t?.name === "string" && t.name.trim())
      .map((t) => ({
        name: t.name.trim(),
        slug: t.slug,
        icon: t.icon || null,
        category: t.category || null,
      }));
  } catch (err) {
    console.error("[skills.service] Failed to read public technologies:", err?.message);
    return [];
  }
}
