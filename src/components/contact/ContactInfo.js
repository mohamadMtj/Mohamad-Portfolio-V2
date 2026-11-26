import { SocialLinks } from "@/components/common/SocialLinks";
import { buildGmailComposeUrl, sanitizePublicEmail } from "@/lib/email";

/**
 * Minimal Split Contact Introduction & Direct Channels (Server Component).
 * Displays eyebrow, primary heading, concise invitation, subtle abstract geometric accent,
 * dynamic Gmail Compose email link, and CMS social profiles.
 *
 * @param {Object} props
 * @param {Object} props.dict - Dictionary namespace for contactPage (dict.contactPage)
 * @param {"fa"|"en"} [props.locale="fa"] - Active locale
 * @param {Array} [props.socialLinks] - Public social links from CMS
 * @param {string|null} [props.email=null] - Public contact email from CMS profile
 */
export function ContactInfo({ dict, locale = "fa", socialLinks, email = null }) {
  const isFa = locale === "fa";

  const validEmail = sanitizePublicEmail(email);
  const gmailHref = buildGmailComposeUrl(validEmail);

  return (
    <div className="relative flex flex-col gap-8">
      {/* Subtle Restrained Abstract Geometric Detail */}
      <div
        className="pointer-events-none absolute -top-8 start-0 -z-10 h-44 w-44 select-none opacity-65 sm:h-52 sm:w-52"
        aria-hidden="true"
      >
        <div className="absolute inset-0 rounded-full bg-accent/10 blur-2xl" />
        <svg
          viewBox="0 0 200 200"
          fill="none"
          className="h-full w-full text-border-strong/60"
        >
          <circle cx="84" cy="84" r="68" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" />
          <circle cx="84" cy="84" r="44" stroke="currentColor" strokeWidth="1" opacity="0.7" />
          <circle cx="132" cy="36" r="3.5" className="fill-accent" opacity="0.85" />
        </svg>
      </div>

      {/* Introduction Copy */}
      <div className="flex flex-col gap-4">
        <div className="inline-flex items-center gap-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {dict?.eyebrow || (isFa ? "ارتباط و همکاری" : "GET IN TOUCH")}
          </span>
        </div>

        <h1 className="font-editorial text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl leading-[1.14]">
          {dict?.title || (isFa ? "بیایید با هم همکاری کنیم" : "Let's Work Together")}
        </h1>

        {dict?.description && (
          <p className="max-w-md text-base leading-relaxed text-text-secondary sm:text-[17px]">
            {dict.description}
          </p>
        )}
      </div>

      {/* Direct Contact Channels */}
      <div className="flex flex-col gap-6 border-t border-border/70 pt-6">
        {/* Email Channel (Gmail Compose) */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors">
            <svg
              className="h-5 w-5 text-accent"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.6}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
              />
            </svg>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs font-medium text-text-muted">
              {dict?.emailChannelLabel || (isFa ? "ایمیل مستقیم" : "Direct Email")}
            </span>
            {gmailHref ? (
              <a
                href={gmailHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={
                  isFa
                    ? `ارسال ایمیل به ${validEmail} با جیمیل (در تب جدید باز می‌شود)`
                    : `Compose email to ${validEmail} in Gmail (opens in new tab)`
                }
                className="text-sm font-semibold text-foreground transition-colors hover:text-accent break-all rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {validEmail}
              </a>
            ) : (
              <span className="text-sm font-medium text-text-muted">
                {isFa
                  ? "ایمیل مستقیم هنوز در پروفایل ثبت نشده است."
                  : "Direct email is not configured yet."}
              </span>
            )}
          </div>
        </div>

        {/* Social Links */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-medium text-text-muted">
            {dict?.socialChannelLabel || (isFa ? "شبکه‌های اجتماعی" : "Social Profiles")}
          </span>
          <SocialLinks links={socialLinks} locale={locale} variant="hero" />
        </div>
      </div>
    </div>
  );
}
