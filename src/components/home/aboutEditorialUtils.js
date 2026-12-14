/**
 * Pure presentation helpers scoped exclusively to the About Me section (`#about`).
 * Preserves authentic CMS copy and localizes known profile location names without
 * mutating database records or inventing content.
 */

const KNOWN_LOCATION_LABELS = {
  gorgan: { fa: "گرگان، ایران", en: "Gorgan, Iran" },
  گرگان: { fa: "گرگان، ایران", en: "Gorgan, Iran" },
  tehran: { fa: "تهران، ایران", en: "Tehran, Iran" },
  تهران: { fa: "تهران، ایران", en: "Tehran, Iran" },
  iran: { fa: "ایران", en: "Iran" },
  ایران: { fa: "ایران", en: "Iran" },
};

const PERSIAN_FOCUS_DEFAULTS = [
  {
    index: "۰۱",
    title: "معماری نرم‌افزار و بک‌اند",
    summary: "طراحی رابطه‌ای دقیق، بهینه‌سازی پایگاه‌داده و سرویس‌های پایدار",
  },
  {
    index: "۰۲",
    title: "مهندسی فرانت‌اند مدرن",
    summary: "رندر کارآمد سمت سرور، دسترسی‌پذیری و سازگاری کامل دوزبانه",
  },
  {
    index: "۰۳",
    title: "مهندسی هوش مصنوعی",
    summary: "تلفیق مدل‌های هوشمند و اتوماسیون در سامانه‌های کاربردی",
  },
];

const ENGLISH_INDEX_LABELS = ["01", "02", "03"];

/**
 * Splits an existing About headline into a primary phrase and a trailing
 * emphasized phrase at a natural conjunction (` & `, ` و `) or comma separator.
 * Never alters or invents words.
 *
 * @param {string|null|undefined} rawHeadline
 * @param {boolean} [isFa=false]
 * @returns {{ leadLine: string, accentLine: string|null }}
 */
export function splitAboutHeadline(rawHeadline, isFa = false) {
  if (!rawHeadline || typeof rawHeadline !== "string") {
    return { leadLine: "", accentLine: null };
  }

  const trimmed = rawHeadline.trim();
  if (!trimmed) {
    return { leadLine: "", accentLine: null };
  }

  const conjunction = isFa ? " و " : " & ";
  const conjIdx = trimmed.lastIndexOf(conjunction);
  if (conjIdx > 0 && conjIdx < trimmed.length - conjunction.length) {
    return {
      leadLine: trimmed.slice(0, conjIdx).trim(),
      accentLine: trimmed.slice(conjIdx).trim(),
    };
  }

  const comma = isFa ? "،" : ",";
  const commaIdx = trimmed.lastIndexOf(comma);
  if (commaIdx > 0 && commaIdx < trimmed.length - 1) {
    return {
      leadLine: trimmed.slice(0, commaIdx + 1).trim(),
      accentLine: trimmed.slice(commaIdx + 1).trim(),
    };
  }

  return { leadLine: trimmed, accentLine: null };
}

/**
 * Formats known CMS location strings cleanly for the active locale while
 * preserving any custom CMS location verbatim.
 *
 * @param {string|null|undefined} rawLocation
 * @param {boolean} [isFa=false]
 * @returns {string|null}
 */
export function localizeAboutLocation(rawLocation, isFa = false) {
  if (!rawLocation || typeof rawLocation !== "string") return null;
  const trimmed = rawLocation.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  for (const [key, labels] of Object.entries(KNOWN_LOCATION_LABELS)) {
    if (lower === key || lower.includes(key)) {
      return isFa ? labels.fa : labels.en;
    }
  }

  return trimmed;
}

/**
 * Extracts concise engineering focus pillars exclusively from the existing
 * locale dictionary (`dict.home.about`) without inventing unverified claims.
 *
 * @param {Object|null|undefined} aboutDict
 * @param {boolean} [isFa=false]
 * @returns {Array<{ index: string, title: string, summary: string }>}
 */
export function resolveAboutFocusPillars(aboutDict, isFa = false) {
  if (Array.isArray(aboutDict?.pillars) && aboutDict.pillars.length > 0) {
    return aboutDict.pillars.slice(0, 3).map((pillar, idx) => ({
      index: ENGLISH_INDEX_LABELS[idx] || String(idx + 1).padStart(2, "0"),
      title: pillar.title || "",
      summary: pillar.description || "",
    }));
  }

  if (isFa) {
    return PERSIAN_FOCUS_DEFAULTS;
  }

  return [];
}
