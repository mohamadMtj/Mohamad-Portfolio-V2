/**
 * Utility functions, validators, and payload builders for Admin Project forms.
 * Follows the backend validation contract defined in admin.projects.service.js.
 */

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const VALID_PUBLISH_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

export const DEFAULT_CREATE_FORM_STATE = {
  slug: "",
  categoryId: "",
  isFeatured: false,
  displayOrder: "0",
  demoUrl: "",
  githubUrl: "",
  featuredImageUrl: "",
  featuredImageAssetId: null,
  featuredImageAsset: null,
  startDate: "",
  endDate: "",
  technologyIds: [],
  // Persian Translation (Required)
  faTitle: "",
  faShortDescription: "",
  faFullContent: "",
  faStatus: "DRAFT",
  // English Translation (Optional)
  isEnglishEnabled: false,
  enTitle: "",
  enShortDescription: "",
  enFullContent: "",
  enStatus: "DRAFT",
};

/**
 * Validates a slug according to backend rules.
 *
 * @param {string} slug
 * @returns {boolean}
 */
export function isValidSlug(slug) {
  if (!slug || typeof slug !== "string") return false;
  const trimmed = slug.trim();
  if (trimmed.length < 3 || trimmed.length > 100) return false;
  return SLUG_REGEX.test(trimmed);
}

/**
 * Validates an external URL matching backend security rules.
 *
 * @param {string} rawUrl
 * @returns {{valid: boolean, error?: string}}
 */
export function validateFormUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: true };
  }

  const trimmed = rawUrl.trim();
  if (trimmed === "") return { valid: true };

  if (trimmed.includes("..") || trimmed.toLowerCase().includes("%2e")) {
    return { valid: false, error: "آدرس اینترنتی نامعتبر است (مسیر غیرمجاز)" };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, error: "پروتکل باید http یا https باشد" };
    }

    if (parsed.username || parsed.password) {
      return { valid: false, error: "درج نام کاربری یا رمز عبور در آدرس مجاز نیست" };
    }

    if (!parsed.hostname || parsed.hostname.length < 3) {
      return { valid: false, error: "دامنه آدرس نامعتبر است" };
    }

    if (!parsed.hostname.includes(".") && parsed.hostname !== "localhost") {
      return { valid: false, error: "دامنه آدرس باید حداقل دارای یک نقطه باشد" };
    }

    return { valid: true };
  } catch {
    return { valid: false, error: "فرمت آدرس نامعتبر است" };
  }
}

const APPROVED_FORM_MEDIA_PATH_PREFIXES = [
  "/uploads/",
  "/images/",
  "/media/",
  "/assets/",
  "/static/",
];

/**
 * Validates a cover image URL or approved local relative media path
 * (/uploads/, /images/, /media/, /assets/, /static/) matching backend security rules.
 *
 * @param {string} rawUrl
 * @returns {{valid: boolean, error?: string}}
 */
export function validateFormMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: true };
  }

  const trimmed = rawUrl.trim();
  if (trimmed === "") return { valid: true };

  if (
    trimmed.includes("..") ||
    trimmed.includes("%2e") ||
    trimmed.includes("%2E") ||
    trimmed.includes("\\") ||
    /[\x00-\x1f\x7f\s<>"']/.test(trimmed)
  ) {
    return { valid: false, error: "آدرس تصویر نامعتبر است (کاراکتر یا مسیر غیرمجاز)" };
  }

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("//")) {
      return { valid: false, error: "آدرس نسبی تصویر نامعتبر است" };
    }
    const isApprovedLocal = APPROVED_FORM_MEDIA_PATH_PREFIXES.some(
      (prefix) => trimmed.startsWith(prefix) && trimmed.length > prefix.length
    );
    if (!isApprovedLocal) {
      return {
        valid: false,
        error: "مسیر محلی تصویر باید با /uploads/، /images/ یا /media/ شروع شود",
      };
    }
    return { valid: true };
  }

  return validateFormUrl(trimmed);
}

/**
 * Validates date range logic.
 *
 * @param {string} startRaw
 * @param {string} endRaw
 * @returns {{valid: boolean, error?: string}}
 */
export function validateFormDateRange(startRaw, endRaw) {
  let startDate = null;
  let endDate = null;

  if (startRaw && startRaw.trim()) {
    const parsed = new Date(startRaw);
    if (isNaN(parsed.getTime())) {
      return { valid: false, error: "INVALID_START_DATE" };
    }
    startDate = parsed;
  }

  if (endRaw && endRaw.trim()) {
    const parsed = new Date(endRaw);
    if (isNaN(parsed.getTime())) {
      return { valid: false, error: "INVALID_END_DATE" };
    }
    endDate = parsed;
  }

  if (startDate && endDate && endDate < startDate) {
    return { valid: false, error: "END_DATE_BEFORE_START_DATE" };
  }

  return { valid: true };
}

/**
 * Validates all fields of the Project Create Form.
 *
 * @param {typeof DEFAULT_CREATE_FORM_STATE} formData
 * @returns {{isValid: boolean, errors: Record<string, string>}}
 */
export function validateProjectCreateForm(formData) {
  const errors = {};

  // 1. Slug
  const slug = (formData.slug || "").trim();
  if (!slug) {
    errors.slug = "وارد کردن نامک (slug) الزامی است.";
  } else if (!isValidSlug(slug)) {
    errors.slug = "نامک باید بین ۳ تا ۱۰۰ کاراکتر و فقط شامل حروف کوچک انگلیسی، ارقام و خط تیره (-) باشد.";
  }

  // 2. Display Order
  if (formData.displayOrder !== undefined && formData.displayOrder !== null && formData.displayOrder !== "") {
    const orderNum = Number(formData.displayOrder);
    if (!Number.isInteger(orderNum) || orderNum < 0) {
      errors.displayOrder = "ترتیب نمایش باید یک عدد صحیح نامنفی (۰ یا بزرگتر) باشد.";
    }
  }

  // 3. Persian Translation (Mandatory)
  const faTitle = (formData.faTitle || "").trim();
  if (!faTitle) {
    errors.faTitle = "عنوان پروژه به زبان فارسی الزامی است.";
  } else if (faTitle.length > 200) {
    errors.faTitle = "عنوان فارسی نمی‌تواند بیش از ۲۰۰ کاراکتر باشد.";
  }

  const faShortDescription = (formData.faShortDescription || "").trim();
  if (!faShortDescription) {
    errors.faShortDescription = "توضیحات کوتاه به زبان فارسی الزامی است.";
  } else if (faShortDescription.length > 1000) {
    errors.faShortDescription = "توضیحات کوتاه فارسی نمی‌تواند بیش از ۱۰۰۰ کاراکتر باشد.";
  }

  // 4. English Translation (Conditional if enabled)
  if (formData.isEnglishEnabled) {
    const enTitle = (formData.enTitle || "").trim();
    const enShortDescription = (formData.enShortDescription || "").trim();

    if (!enTitle) {
      errors.enTitle = "عنوان انگلیسی در صورت فعال بودن ترجمه الزامی است.";
    } else if (enTitle.length > 200) {
      errors.enTitle = "عنوان انگلیسی نمی‌تواند بیش از ۲۰۰ کاراکتر باشد.";
    }

    if (!enShortDescription) {
      errors.enShortDescription = "توضیحات کوتاه انگلیسی در صورت فعال بودن ترجمه الزامی است.";
    } else if (enShortDescription.length > 1000) {
      errors.enShortDescription = "توضیحات کوتاه انگلیسی نمی‌تواند بیش از ۱۰۰۰ کاراکتر باشد.";
    }
  }

  // 5. External URLs
  if (formData.demoUrl) {
    const urlCheck = validateFormUrl(formData.demoUrl);
    if (!urlCheck.valid) {
      errors.demoUrl = urlCheck.error || "آدرس دمو نامعتبر است.";
    }
  }

  if (formData.githubUrl) {
    const urlCheck = validateFormUrl(formData.githubUrl);
    if (!urlCheck.valid) {
      errors.githubUrl = urlCheck.error || "آدرس گیت‌هاب نامعتبر است.";
    }
  }

  if (formData.featuredImageUrl) {
    const mediaUrlCheck = validateFormMediaUrl(formData.featuredImageUrl);
    if (!mediaUrlCheck.valid) {
      errors.featuredImageUrl = mediaUrlCheck.error || "آدرس تصویر کاور نامعتبر است.";
    }
  }

  // 6. Dates
  const dateCheck = validateFormDateRange(formData.startDate, formData.endDate);
  if (!dateCheck.valid) {
    if (dateCheck.error === "INVALID_START_DATE") {
      errors.startDate = "تاریخ شروع نامعتبر است.";
    } else if (dateCheck.error === "INVALID_END_DATE") {
      errors.endDate = "تاریخ پایان نامعتبر است.";
    } else if (dateCheck.error === "END_DATE_BEFORE_START_DATE") {
      errors.endDate = "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Builds the exact API payload expected by POST /api/admin/projects.
 *
 * @param {typeof DEFAULT_CREATE_FORM_STATE} formData
 * @returns {Object}
 */
export function buildProjectCreatePayload(formData) {
  const slug = (formData.slug || "").trim();
  const categoryId = formData.categoryId && formData.categoryId.trim() ? formData.categoryId.trim() : null;
  const isFeatured = Boolean(formData.isFeatured);
  const displayOrder = formData.displayOrder !== "" && !isNaN(Number(formData.displayOrder))
    ? Math.max(0, parseInt(formData.displayOrder, 10))
    : 0;

  const demoUrl = formData.demoUrl && formData.demoUrl.trim() ? formData.demoUrl.trim() : null;
  const githubUrl = formData.githubUrl && formData.githubUrl.trim() ? formData.githubUrl.trim() : null;
  const featuredImageAssetId = formData.featuredImageAssetId
    ? String(formData.featuredImageAssetId).trim()
    : null;
  const featuredImageUrl = formData.featuredImageUrl && formData.featuredImageUrl.trim()
    ? formData.featuredImageUrl.trim()
    : null;

  const startDate = formData.startDate && formData.startDate.trim()
    ? new Date(formData.startDate).toISOString()
    : null;
  const endDate = formData.endDate && formData.endDate.trim()
    ? new Date(formData.endDate).toISOString()
    : null;

  const technologyIds = Array.isArray(formData.technologyIds)
    ? Array.from(new Set(formData.technologyIds.filter(Boolean)))
    : [];

  const translations = {
    fa: {
      title: (formData.faTitle || "").trim(),
      shortDescription: (formData.faShortDescription || "").trim(),
      fullContent: (formData.faFullContent || "").trim() || null,
      status: VALID_PUBLISH_STATUSES.includes(formData.faStatus) ? formData.faStatus : "DRAFT",
    },
  };

  if (formData.isEnglishEnabled && (formData.enTitle || "").trim()) {
    translations.en = {
      title: formData.enTitle.trim(),
      shortDescription: (formData.enShortDescription || "").trim(),
      fullContent: (formData.enFullContent || "").trim() || null,
      status: VALID_PUBLISH_STATUSES.includes(formData.enStatus) ? formData.enStatus : "DRAFT",
    };
  }

  return {
    slug,
    categoryId,
    isFeatured,
    displayOrder,
    demoUrl,
    githubUrl,
    featuredImageAssetId,
    featuredImageUrl,
    startDate,
    endDate,
    technologyIds,
    translations,
  };
}

/**
 * Maps server-side error responses to client field errors.
 *
 * @param {Object} responseBody
 * @returns {{formError: string, fieldErrors: Record<string, string>}}
 */
export function mapServerErrorsToForm(responseBody) {
  const fieldErrors = {};
  let formError = "خطایی در پردازش اطلاعات رخ داد.";

  if (!responseBody || typeof responseBody !== "object") {
    return { formError, fieldErrors };
  }

  if (responseBody.error === "SLUG_ALREADY_EXISTS") {
    fieldErrors.slug = "این نامک (slug) قبلاً برای پروژه دیگری ثبت شده است. لطفاً نامک دیگری انتخاب کنید.";
    formError = "نامک وارد شده تکراری است.";
    return { formError, fieldErrors };
  }

  if (responseBody.error === "UNAUTHORIZED") {
    formError = "نشست کاربری شما منقضی شده است. لطفاً مجدداً وارد حساب مدیریت شوید.";
    return { formError, fieldErrors };
  }

  if (responseBody.error === "FORBIDDEN" || responseBody.status === 403) {
    formError = "خطای امنیتی (CSRF): درخواست نامعتبر است یا مبدأ درخواست مطابقت ندارد.";
    return { formError, fieldErrors };
  }

  if (responseBody.error === "NOT_FOUND" || responseBody.status === 404) {
    formError = "پروژه مورد نظر در سیستم یافت نشد.";
    return { formError, fieldErrors };
  }

  if (responseBody.error === "UNSUPPORTED_MEDIA_TYPE" || responseBody.status === 415) {
    formError = "فرمت داده ارسالی پشتیبانی نمی‌شود (تنها فرمت JSON مجاز است).";
    return { formError, fieldErrors };
  }

  if (responseBody.error === "PAYLOAD_TOO_LARGE" || responseBody.status === 413) {
    formError = "حجم اطلاعات ارسالی بیش از حد مجاز (۶۴ کیلوبایت) است. لطفاً محتوای پروژه را کوتاه‌تر کنید.";
    return { formError, fieldErrors };
  }

  if (responseBody.error === "VALIDATION_ERROR" && responseBody.fieldErrors) {
    formError = "لطفاً خطاهای مشخص‌شده در فرم را اصلاح نمایید.";
    const beErrors = responseBody.fieldErrors;

    if (beErrors.slug) fieldErrors.slug = "فرمت نامک نامعتبر است.";
    if (beErrors.fa_title) fieldErrors.faTitle = "عنوان فارسی الزامی است.";
    if (beErrors.fa_shortDescription) fieldErrors.faShortDescription = "توضیحات کوتاه فارسی الزامی است.";
    if (beErrors.en_title) fieldErrors.enTitle = "عنوان انگلیسی نامعتبر یا الزامی است.";
    if (beErrors.en_shortDescription) fieldErrors.enShortDescription = "توضیحات کوتاه انگلیسی نامعتبر یا الزامی است.";
    if (beErrors.demoUrl) fieldErrors.demoUrl = "آدرس دمو نامعتبر است.";
    if (beErrors.githubUrl) fieldErrors.githubUrl = "آدرس گیت‌هاب نامعتبر است.";
    if (beErrors.startDate) fieldErrors.startDate = "تاریخ شروع نامعتبر است.";
    if (beErrors.endDate) fieldErrors.endDate = "تاریخ پایان نامعتبر است یا قبل از تاریخ شروع است.";
    if (beErrors.displayOrder) fieldErrors.displayOrder = "ترتیب نمایش باید یک عدد صحیح باشد.";
    if (beErrors.categoryId) fieldErrors.categoryId = "دسته‌بندی انتخابی در سیستم یافت نشد.";
    if (beErrors.technologyIds) fieldErrors.technologyIds = "یک یا چند فناوری انتخابی معتبر نیستند.";
    if (beErrors.featuredImageAssetId) {
      fieldErrors.featuredImageAssetId = "تصویر کاور انتخاب‌شده در کتابخانه رسانه یافت نشد یا معتبر نیست.";
    }
    if (beErrors.featuredImageUrl) {
      fieldErrors.featuredImageUrl = "آدرس تصویر کاور نامعتبر یا غیرمجاز است.";
    }

    return { formError, fieldErrors };
  }

  if (responseBody.message) {
    formError = responseBody.message;
  }

  return { formError, fieldErrors };
}

/**
 * Normalizes an ISO date string or Date object to YYYY-MM-DD for HTML date inputs.
 *
 * @param {string|Date|null|undefined} dateVal
 * @returns {string}
 */
export function formatDateForInput(dateVal) {
  if (!dateVal) return "";
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

/**
 * Normalizes a loaded project entity into the structure required by the Edit Form.
 * Handles missing English translation, independent statuses, date formatting,
 * technology join records, and nullable fields.
 *
 * @param {Object} project
 * @returns {typeof DEFAULT_CREATE_FORM_STATE & { featuredImageAssetId: string|null }}
 */
export function formatProjectForEditForm(project) {
  if (!project || typeof project !== "object") {
    return {
      ...DEFAULT_CREATE_FORM_STATE,
      featuredImageAssetId: null,
      featuredImageAsset: null,
    };
  }

  // 1. Translations extraction
  let faTrans = null;
  let enTrans = null;

  if (Array.isArray(project.translations)) {
    faTrans = project.translations.find(
      (t) => t.language?.code === "fa" || t.languageCode === "fa" || t.languageId === "fa"
    );
    enTrans = project.translations.find(
      (t) => t.language?.code === "en" || t.languageCode === "en" || t.languageId === "en"
    );
  } else if (project.translations && typeof project.translations === "object") {
    faTrans = project.translations.fa || null;
    enTrans = project.translations.en || null;
  }

  // 2. Technology IDs extraction
  let technologyIds = [];
  if (Array.isArray(project.technologies)) {
    technologyIds = project.technologies
      .map((pt) => pt.technologyId || pt.technology?.id || (typeof pt === "string" ? pt : null))
      .filter(Boolean);
  } else if (Array.isArray(project.technologyIds)) {
    technologyIds = project.technologyIds.filter(Boolean);
  }

  // 3. Category ID extraction
  const categoryId = project.categoryId || project.category?.id || "";

  // 4. Dates formatting
  const startDate = formatDateForInput(project.startDate);
  const endDate = formatDateForInput(project.endDate);

  // 5. English enablement flag
  const hasEnglish = Boolean(
    enTrans &&
      (enTrans.title || enTrans.shortDescription || enTrans.fullContent || enTrans.status)
  );

  return {
    slug: project.slug ? String(project.slug) : "",
    categoryId: categoryId ? String(categoryId) : "",
    isFeatured: Boolean(project.isFeatured),
    displayOrder:
      project.displayOrder !== undefined && project.displayOrder !== null
        ? String(project.displayOrder)
        : "0",
    demoUrl: project.demoUrl ? String(project.demoUrl) : "",
    githubUrl: project.githubUrl ? String(project.githubUrl) : "",
    featuredImageUrl: project.featuredImageUrl ? String(project.featuredImageUrl) : "",
    featuredImageAssetId: project.featuredImageAssetId || null,
    featuredImageAsset: project.featuredImageAsset || null,
    startDate,
    endDate,
    technologyIds: Array.from(new Set(technologyIds)),
    // Persian Translation (Required)
    faTitle: faTrans?.title ? String(faTrans.title) : "",
    faShortDescription: faTrans?.shortDescription ? String(faTrans.shortDescription) : "",
    faFullContent: faTrans?.fullContent ? String(faTrans.fullContent) : "",
    faStatus: faTrans?.status && VALID_PUBLISH_STATUSES.includes(faTrans.status) ? faTrans.status : "DRAFT",
    // English Translation (Optional)
    isEnglishEnabled: hasEnglish,
    enTitle: enTrans?.title ? String(enTrans.title) : "",
    enShortDescription: enTrans?.shortDescription ? String(enTrans.shortDescription) : "",
    enFullContent: enTrans?.fullContent ? String(enTrans.fullContent) : "",
    enStatus: enTrans?.status && VALID_PUBLISH_STATUSES.includes(enTrans.status) ? enTrans.status : "DRAFT",
  };
}

/**
 * Checks whether the current form state has unsaved modifications compared to initial data.
 *
 * @param {Object} formData
 * @param {Object} initialData
 * @returns {boolean}
 */
export function isFormDirty(formData, initialData = {}) {
  if (!formData || typeof formData !== "object") return false;

  // Slug
  if ((formData.slug || "").trim() !== (initialData.slug || "").trim()) return true;

  // Category
  if ((formData.categoryId || "") !== (initialData.categoryId || "")) return true;

  // isFeatured (strict boolean)
  if (Boolean(formData.isFeatured) !== Boolean(initialData.isFeatured)) return true;

  // displayOrder (string / number check)
  const currentOrder = formData.displayOrder !== "" && !isNaN(Number(formData.displayOrder))
    ? parseInt(formData.displayOrder, 10)
    : 0;
  const initialOrder = initialData.displayOrder !== "" && !isNaN(Number(initialData.displayOrder))
    ? parseInt(initialData.displayOrder, 10)
    : 0;
  if (currentOrder !== initialOrder) return true;

  // URLs & Cover Image Association
  if ((formData.demoUrl || "").trim() !== (initialData.demoUrl || "").trim()) return true;
  if ((formData.githubUrl || "").trim() !== (initialData.githubUrl || "").trim()) return true;
  if ((formData.featuredImageUrl || "").trim() !== (initialData.featuredImageUrl || "").trim()) return true;
  if ((formData.featuredImageAssetId || null) !== (initialData.featuredImageAssetId || null)) return true;

  // Dates
  if ((formData.startDate || "") !== (initialData.startDate || "")) return true;
  if ((formData.endDate || "") !== (initialData.endDate || "")) return true;

  // Technologies
  const initialTechs = Array.from(new Set(initialData.technologyIds || [])).sort();
  const currentTechs = Array.from(new Set(formData.technologyIds || [])).sort();
  if (initialTechs.length !== currentTechs.length || initialTechs.some((id, i) => id !== currentTechs[i])) {
    return true;
  }

  // Persian Translation
  if ((formData.faTitle || "").trim() !== (initialData.faTitle || "").trim()) return true;
  if ((formData.faShortDescription || "").trim() !== (initialData.faShortDescription || "").trim()) return true;
  if ((formData.faFullContent || "").trim() !== (initialData.faFullContent || "").trim()) return true;
  if (formData.faStatus !== initialData.faStatus) return true;

  // English Translation
  if (Boolean(formData.isEnglishEnabled) !== Boolean(initialData.isEnglishEnabled)) return true;
  if ((formData.enTitle || "").trim() !== (initialData.enTitle || "").trim()) return true;
  if ((formData.enShortDescription || "").trim() !== (initialData.enShortDescription || "").trim()) return true;
  if ((formData.enFullContent || "").trim() !== (initialData.enFullContent || "").trim()) return true;
  if (formData.enStatus !== initialData.enStatus) return true;

  return false;
}

/**
 * Validates the Project Edit Form inputs.
 *
 * @param {Object} formData
 * @param {Object} [initialData={}]
 * @returns {{isValid: boolean, errors: Record<string, string>}}
 */
export function validateProjectEditForm(formData, initialData = {}) {
  const errors = {};

  // 1. Slug (must be valid if present or changed)
  const slug = (formData.slug || "").trim();
  if (!slug) {
    errors.slug = "وارد کردن نامک (slug) الزامی است.";
  } else if (!isValidSlug(slug)) {
    errors.slug = "نامک باید بین ۳ تا ۱۰۰ کاراکتر و فقط شامل حروف کوچک انگلیسی، ارقام و خط تیره (-) باشد.";
  }

  // 2. Display Order
  if (formData.displayOrder !== undefined && formData.displayOrder !== null && formData.displayOrder !== "") {
    const orderNum = Number(formData.displayOrder);
    if (!Number.isInteger(orderNum) || orderNum < 0) {
      errors.displayOrder = "ترتیب نمایش باید یک عدد صحیح نامنفی (۰ یا بزرگتر) باشد.";
    }
  }

  // 3. Persian Translation (Mandatory)
  const faTitle = (formData.faTitle || "").trim();
  if (!faTitle) {
    errors.faTitle = "عنوان پروژه به زبان فارسی الزامی است.";
  } else if (faTitle.length > 200) {
    errors.faTitle = "عنوان فارسی نمی‌تواند بیش از ۲۰۰ کاراکتر باشد.";
  }

  const faShortDescription = (formData.faShortDescription || "").trim();
  if (!faShortDescription) {
    errors.faShortDescription = "توضیحات کوتاه به زبان فارسی الزامی است.";
  } else if (faShortDescription.length > 1000) {
    errors.faShortDescription = "توضیحات کوتاه فارسی نمی‌تواند بیش از ۱۰۰۰ کاراکتر باشد.";
  }

  // 4. English Translation
  // In Edit mode, if English is enabled OR if either English title or description is typed:
  if (formData.isEnglishEnabled || (formData.enTitle || "").trim() || (formData.enShortDescription || "").trim()) {
    const enTitle = (formData.enTitle || "").trim();
    const enShortDescription = (formData.enShortDescription || "").trim();

    if (!enTitle) {
      errors.enTitle = "عنوان انگلیسی در صورت فعال بودن ترجمه الزامی است.";
    } else if (enTitle.length > 200) {
      errors.enTitle = "عنوان انگلیسی نمی‌تواند بیش از ۲۰۰ کاراکتر باشد.";
    }

    if (!enShortDescription) {
      errors.enShortDescription = "توضیحات کوتاه انگلیسی در صورت فعال بودن ترجمه الزامی است.";
    } else if (enShortDescription.length > 1000) {
      errors.enShortDescription = "توضیحات کوتاه انگلیسی نمی‌تواند بیش از ۱۰۰۰ کاراکتر باشد.";
    }
  }

  // 5. External URLs
  if (formData.demoUrl) {
    const urlCheck = validateFormUrl(formData.demoUrl);
    if (!urlCheck.valid) {
      errors.demoUrl = urlCheck.error || "آدرس دمو نامعتبر است.";
    }
  }

  if (formData.githubUrl) {
    const urlCheck = validateFormUrl(formData.githubUrl);
    if (!urlCheck.valid) {
      errors.githubUrl = urlCheck.error || "آدرس گیت‌هاب نامعتبر است.";
    }
  }

  if (
    formData.featuredImageUrl &&
    (formData.featuredImageUrl || "").trim() !== (initialData.featuredImageUrl || "").trim()
  ) {
    const mediaUrlCheck = validateFormMediaUrl(formData.featuredImageUrl);
    if (!mediaUrlCheck.valid) {
      errors.featuredImageUrl = mediaUrlCheck.error || "آدرس تصویر کاور نامعتبر است.";
    }
  }

  // 6. Dates
  const dateCheck = validateFormDateRange(formData.startDate, formData.endDate);
  if (!dateCheck.valid) {
    if (dateCheck.error === "INVALID_START_DATE") {
      errors.startDate = "تاریخ شروع نامعتبر است.";
    } else if (dateCheck.error === "INVALID_END_DATE") {
      errors.endDate = "تاریخ پایان نامعتبر است.";
    } else if (dateCheck.error === "END_DATE_BEFORE_START_DATE") {
      errors.endDate = "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Builds the exact partial update payload expected by PUT /api/admin/projects/[id].
 * Enforces partial update semantics:
 * - Unchanged fields are omitted.
 * - Explicitly cleared fields are sent as null.
 * - Boolean false and numeric 0 are recognized as real changes.
 * - Technology join reconciliation: [] clears all associations; omitted preserves them.
 * - Independent translation preservation: unchanged translations are omitted, leaving them intact in DB.
 * - Disabling/hiding English section NEVER deletes existing English translations.
 *
 * @param {Object} formData
 * @param {Object} [initialData={}]
 * @returns {Object}
 */
export function buildProjectUpdatePayload(formData, initialData = {}) {
  const payload = {};
  const hasInitial = Object.keys(initialData).length > 0;

  // 1. Slug
  const currentSlug = (formData.slug || "").trim();
  const initialSlug = (initialData.slug || "").trim();
  if (!hasInitial || currentSlug !== initialSlug) {
    payload.slug = currentSlug;
  }

  // 2. Category
  const currentCategory = (formData.categoryId || "").trim();
  const initialCategory = (initialData.categoryId || "").trim();
  if (!hasInitial || currentCategory !== initialCategory) {
    payload.categoryId = currentCategory ? currentCategory : null;
  }

  // 3. isFeatured (strict boolean)
  if (!hasInitial || Boolean(formData.isFeatured) !== Boolean(initialData.isFeatured)) {
    payload.isFeatured = Boolean(formData.isFeatured);
  }

  // 4. displayOrder (strict integer)
  const currentOrder = formData.displayOrder !== "" && !isNaN(Number(formData.displayOrder))
    ? Math.max(0, parseInt(formData.displayOrder, 10))
    : 0;
  const initialOrder = initialData.displayOrder !== "" && !isNaN(Number(initialData.displayOrder))
    ? Math.max(0, parseInt(initialData.displayOrder, 10))
    : 0;
  if (!hasInitial || currentOrder !== initialOrder || String(formData.displayOrder) !== String(initialData.displayOrder)) {
    payload.displayOrder = currentOrder;
  }

  // 5. External URLs
  const currentDemo = (formData.demoUrl || "").trim();
  const initialDemo = (initialData.demoUrl || "").trim();
  if (!hasInitial || currentDemo !== initialDemo) {
    payload.demoUrl = currentDemo ? currentDemo : null;
  }

  const currentGithub = (formData.githubUrl || "").trim();
  const initialGithub = (initialData.githubUrl || "").trim();
  if (!hasInitial || currentGithub !== initialGithub) {
    payload.githubUrl = currentGithub ? currentGithub : null;
  }

  const currentFeaturedAssetId = formData.featuredImageAssetId || null;
  const initialFeaturedAssetId = initialData.featuredImageAssetId || null;
  if (!hasInitial || currentFeaturedAssetId !== initialFeaturedAssetId) {
    payload.featuredImageAssetId = currentFeaturedAssetId;
  }

  const currentFeaturedImg = (formData.featuredImageUrl || "").trim();
  const initialFeaturedImg = (initialData.featuredImageUrl || "").trim();
  if (!hasInitial || currentFeaturedImg !== initialFeaturedImg) {
    payload.featuredImageUrl = currentFeaturedImg ? currentFeaturedImg : null;
  }

  // 6. Dates
  const currentStart = (formData.startDate || "").trim();
  const initialStart = (initialData.startDate || "").trim();
  if (!hasInitial || currentStart !== initialStart) {
    payload.startDate = currentStart ? new Date(currentStart).toISOString() : null;
  }

  const currentEnd = (formData.endDate || "").trim();
  const initialEnd = (initialData.endDate || "").trim();
  if (!hasInitial || currentEnd !== initialEnd) {
    payload.endDate = currentEnd ? new Date(currentEnd).toISOString() : null;
  }

  // 7. Technologies
  const initialTechs = Array.from(new Set(initialData.technologyIds || [])).sort();
  const currentTechs = Array.from(new Set(formData.technologyIds || [])).sort();
  const techChanged = !hasInitial || initialTechs.length !== currentTechs.length || initialTechs.some((id, i) => id !== currentTechs[i]);
  if (techChanged) {
    payload.technologyIds = Array.from(new Set(formData.technologyIds || []));
  }

  // 8. Translations
  const translations = {};

  // Persian
  const faTitleChanged = !hasInitial || (formData.faTitle || "").trim() !== (initialData.faTitle || "").trim();
  const faShortDescChanged = !hasInitial || (formData.faShortDescription || "").trim() !== (initialData.faShortDescription || "").trim();
  const faContentChanged = !hasInitial || (formData.faFullContent || "").trim() !== (initialData.faFullContent || "").trim();
  const faStatusChanged = !hasInitial || formData.faStatus !== initialData.faStatus;

  if (faTitleChanged || faShortDescChanged || faContentChanged || faStatusChanged) {
    translations.fa = {
      title: (formData.faTitle || "").trim(),
      shortDescription: (formData.faShortDescription || "").trim(),
      fullContent: (formData.faFullContent || "").trim() || null,
      status: VALID_PUBLISH_STATUSES.includes(formData.faStatus) ? formData.faStatus : "DRAFT",
    };
  }

  // English
  const englishExisted = Boolean(initialData.isEnglishEnabled && (initialData.enTitle || initialData.enShortDescription));
  const enTitleChanged = (formData.enTitle || "").trim() !== (initialData.enTitle || "").trim();
  const enShortDescChanged = (formData.enShortDescription || "").trim() !== (initialData.enShortDescription || "").trim();
  const enContentChanged = (formData.enFullContent || "").trim() !== (initialData.enFullContent || "").trim();
  const enStatusChanged = formData.enStatus !== initialData.enStatus;

  if (formData.isEnglishEnabled) {
    if (!englishExisted) {
      // Adding new English translation
      if ((formData.enTitle || "").trim()) {
        translations.en = {
          title: (formData.enTitle || "").trim(),
          shortDescription: (formData.enShortDescription || "").trim(),
          fullContent: (formData.enFullContent || "").trim() || null,
          status: VALID_PUBLISH_STATUSES.includes(formData.enStatus) ? formData.enStatus : "DRAFT",
        };
      }
    } else {
      // English existed initially; check if any English field changed
      if (enTitleChanged || enShortDescChanged || enContentChanged || enStatusChanged) {
        translations.en = {
          title: (formData.enTitle || "").trim(),
          shortDescription: (formData.enShortDescription || "").trim(),
          fullContent: (formData.enFullContent || "").trim() || null,
          status: VALID_PUBLISH_STATUSES.includes(formData.enStatus) ? formData.enStatus : "DRAFT",
        };
      }
    }
  }
  // Note: If formData.isEnglishEnabled is false, per Requirement 7, we NEVER delete existing English.
  // We simply do not include 'en' in translations, preserving existing English in DB.

  if (Object.keys(translations).length > 0) {
    payload.translations = translations;
  }

  return payload;
}

