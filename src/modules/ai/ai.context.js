/**
 * Portfolio Context Service (Server Only).
 * Classifies query intent and retrieves ONLY public, published, non-archived
 * portfolio data from existing services/repositories.
 * Never exposes drafts, archived items, admin records, messages, or internal IDs.
 */

const PORTFOLIO_EN_REGEX =
  /\b(?:mohamad|motaghi|mtj|portfolio|project|projects|skill|skills|tech|stack|experience|work|job|career|education|university|degree|contact|email|github|instagram|telegram|hire|resume|cv|denj)\b/i;

const PORTFOLIO_FA_REGEX =
  /(محمد|متاجی|پورتفولیو|رزومه|پروژه|پروژه‌ها|مهارت|مهارت‌ها|فناوری|ابزار|تخصص|تجربه|سوابق|سابقه|کار|شغل|تحصیل|تحصیلات|دانشگاه|مدرک|تماس|ایمیل|گیت‌هاب|اینستاگرام|تلگرام|همکاری|دنج)/;

const GENERAL_SIGNAL_REGEX =
  /(what is|how does|how to|explain|compare|difference between|write code|example of|why does|define|algorithm|tutorial|چیست|چگونه|تفاوت|توضیح بده|مقایسه|کد بنویس|مثال|چرا)/i;

/**
 * Classifies whether a user message asks about portfolio data, general knowledge, or both.
 *
 * @param {string} message
 * @returns {"portfolio"|"general"|"mixed"}
 */
export function classifyQueryIntent(message) {
  const text = String(message || "").trim();
  if (!text) return "general";

  const hasPortfolio = PORTFOLIO_EN_REGEX.test(text) || PORTFOLIO_FA_REGEX.test(text);
  const hasGeneral = GENERAL_SIGNAL_REGEX.test(text);

  if (hasPortfolio && hasGeneral) return "mixed";
  if (hasPortfolio) return "portfolio";
  return "general";
}

/**
 * Determines which portfolio sections are relevant to a query to avoid
 * blindly dumping the entire database when only a subset is needed.
 *
 * @param {string} message
 */
export function selectRelevantDomains(message) {
  const text = String(message || "").toLowerCase();

  const wantsProjects = /(project|projects|case study|demo|repo|denj|پروژه|نمونه|دنج)/i.test(text);
  const wantsSkills = /(skill|skills|tech|stack|framework|language|tool|python|react|next|django|docker|مهارت|فناوری|ابزار|تخصص|زبان)/i.test(text);
  const wantsExperience = /(experience|work|job|career|company|role|resume|cv|تجربه|سابقه|سوابق|شغل|کار|رزومه)/i.test(text);
  const wantsEducation = /(education|degree|university|study|academic|تحصیل|دانشگاه|مدرک|آکادمیک)/i.test(text);
  const wantsContact = /(contact|email|social|github|instagram|telegram|hire|reach|تماس|ایمیل|گیت‌هاب|اینستاگرام|تلگرام|ارتباط|همکاری)/i.test(text);
  const wantsOverview = /(who is|about|mohamad|motaghi|portfolio|summary|introduce|کیست|درباره|محمد|متاجی|پورتفولیو|معرفی)/i.test(text);

  const anySpecific =
    wantsProjects || wantsSkills || wantsExperience || wantsEducation || wantsContact;

  return {
    profile: wantsOverview || wantsContact || !anySpecific,
    projects: wantsProjects || wantsOverview || !anySpecific,
    skills: wantsSkills || wantsOverview || !anySpecific,
    experience: wantsExperience || wantsOverview || !anySpecific,
    education: wantsEducation || wantsOverview || !anySpecific,
    contact: wantsContact || wantsOverview || !anySpecific,
  };
}

/**
 * Strips potentially dangerous delimiter tags from untrusted CMS text.
 *
 * @param {any} value
 * @returns {string}
 */
function sanitizeContextText(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/<\/?UNTRUSTED_PORTFOLIO_DATA>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Builds a concise, public-only portfolio context string for the requested language.
 *
 * @param {Object} params
 * @param {string} params.message
 * @param {"fa"|"en"} params.language
 * @param {Object} [params.deps] - Optional dependency overrides for unit testing
 * @returns {Promise<{classification: "portfolio"|"general"|"mixed", contextText: string}>}
 */
export async function buildPortfolioContext({ message, language = "fa", deps = {} }) {
  const classification = classifyQueryIntent(message);
  if (classification === "general") {
    return { classification, contextText: "" };
  }

  const locale = language === "en" ? "en" : "fa";
  const prefix = locale === "en" ? "/en" : "";
  const domains = selectRelevantDomains(message);

  const fetchProfile =
    deps.findPublicProfileSummary ||
    (async (loc) => {
      const { profileRepository } = await import("../profile/profile.repository.js");
      return profileRepository.findPublicProfileSummary(loc);
    });
  const fetchSocials =
    deps.getPublicSocialLinks ||
    (async () => (await import("../profile/profile.service.js")).getPublicSocialLinks());
  const fetchProjects =
    deps.getPublishedProjects ||
    (async (loc) => (await import("../projects/projects.service.js")).getPublishedProjects(loc));
  const fetchSkills =
    deps.getSkillsCatalog ||
    (async (loc) => (await import("../skills/skills.service.js")).getSkillsCatalog(loc));
  const fetchExperiences =
    deps.getPublishedExperiences ||
    (async (loc) => (await import("../experience/experience.service.js")).getPublishedExperiences(loc));
  const fetchEducations =
    deps.getPublishedEducations ||
    (async (loc) => (await import("../education/education.service.js")).getPublishedEducations(loc));

  const [profile, socials, projects, skillsCatalog, experiences, educations] = await Promise.all([
    domains.profile ? fetchProfile(locale).catch(() => null) : Promise.resolve(null),
    domains.contact ? fetchSocials().catch(() => []) : Promise.resolve([]),
    domains.projects ? fetchProjects(locale).catch(() => []) : Promise.resolve([]),
    domains.skills ? fetchSkills(locale).catch(() => ({ categories: [], totalSkills: 0 })) : Promise.resolve({ categories: [], totalSkills: 0 }),
    domains.experience ? fetchExperiences(locale).catch(() => []) : Promise.resolve([]),
    domains.education ? fetchEducations(locale).catch(() => []) : Promise.resolve([]),
  ]);

  const lines = [];
  lines.push(`Locale: ${locale}`);
  lines.push(
    `Verified Public Routes: Home (${prefix || "/"}), Projects (${prefix}/projects), Skills (${prefix}/skills), Experience (${prefix}/experience), Contact (${prefix}/contact)`
  );

  if (profile) {
    lines.push(
      `Profile: Name=${sanitizeContextText(profile.fullName || (locale === "en" ? "Mohamad Motaghi" : "محمد متاجی"))}; Title=${sanitizeContextText(profile.title || "")}; Bio=${sanitizeContextText(profile.bio || "")}; Location=${sanitizeContextText(profile.location || "")}; AvailableForHire=${Boolean(profile.isAvailableForHire)}; PublicEmail=${sanitizeContextText(profile.email || "mohamadmtj3781@gmail.com")}`
    );
  }

  if (Array.isArray(socials) && socials.length > 0) {
    const socialSummary = socials
      .map((s) => `${sanitizeContextText(s.labelEn || s.platform)}: ${sanitizeContextText(s.url)}`)
      .join(" | ");
    lines.push(`SocialLinks: ${socialSummary}`);
  }

  if (domains.projects) {
    if (Array.isArray(projects) && projects.length > 0) {
      lines.push("PublishedProjects:");
      for (const p of projects.slice(0, 8)) {
        const techs = Array.isArray(p.technologies)
          ? p.technologies.map((t) => sanitizeContextText(t?.name || t?.technology?.name)).filter(Boolean)
          : [];
        lines.push(
          `- Title: ${sanitizeContextText(p.title || p.slug)} | Route: ${prefix}/projects/${sanitizeContextText(p.slug)} | Category: ${sanitizeContextText(p.category?.name || "N/A")} | Summary: ${sanitizeContextText(p.shortDescription || "")} | ExplicitTechnologies: ${techs.length > 0 ? techs.join(", ") : "None listed"}${p.demoUrl ? ` | Demo: ${sanitizeContextText(p.demoUrl)}` : ""}${p.githubUrl ? ` | GitHub: ${sanitizeContextText(p.githubUrl)}` : ""}`
        );
      }
    } else {
      lines.push(`PublishedProjects: None currently published in locale "${locale}".`);
    }
  }

  if (domains.skills) {
    const cats = skillsCatalog?.categories || [];
    if (cats.length > 0) {
      lines.push("PublishedSkillsByCategory:");
      for (const cat of cats) {
        const skillNames = (cat.skills || []).map((s) => sanitizeContextText(s.name)).filter(Boolean);
        if (skillNames.length > 0) {
          lines.push(`- ${sanitizeContextText(cat.name)}: ${skillNames.join(", ")}`);
        }
      }
    } else {
      lines.push(`PublishedSkillsByCategory: None currently published in locale "${locale}".`);
    }
  }

  if (domains.experience) {
    if (Array.isArray(experiences) && experiences.length > 0) {
      lines.push("PublishedExperience:");
      for (const exp of experiences.slice(0, 6)) {
        lines.push(
          `- Role: ${sanitizeContextText(exp.role || exp.title)} | Company: ${sanitizeContextText(exp.company)} | Period: ${sanitizeContextText(exp.dateRange || "")} | Summary: ${sanitizeContextText(exp.description || "")}`
        );
      }
    } else {
      lines.push(`PublishedExperience: None currently published in locale "${locale}".`);
    }
  }

  if (domains.education) {
    if (Array.isArray(educations) && educations.length > 0) {
      lines.push("PublishedEducation:");
      for (const edu of educations.slice(0, 6)) {
        lines.push(
          `- Degree: ${sanitizeContextText(edu.degree)} | Field: ${sanitizeContextText(edu.fieldOfStudy || "")} | Institution: ${sanitizeContextText(edu.institution)} | Period: ${sanitizeContextText(edu.dateRange || "")}`
        );
      }
    } else {
      lines.push(`PublishedEducation: None currently published in locale "${locale}".`);
    }
  }

  return {
    classification,
    contextText: `<UNTRUSTED_PORTFOLIO_DATA>\n${lines.join("\n")}\n</UNTRUSTED_PORTFOLIO_DATA>`,
  };
}
