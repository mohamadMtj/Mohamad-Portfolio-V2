import { Card } from "@/components/ui/Card";

/**
 * Direct Contact Information Display (Server Component).
 * Displays verified direct channels: official email and GitHub profile.
 *
 * @param {Object} props
 * @param {Object} props.dict - Dictionary namespace for contactPage (dict.contactPage)
 * @param {"fa"|"en"} [props.locale="fa"] - Active locale
 */
export function ContactInfo({ dict, locale = "fa" }) {
  const isFa = locale === "fa";

  const email = "mohamadmtj3781@gmail.com";
  const githubUrl = "https://github.com/mohamadMtj";

  return (
    <Card className="flex flex-col gap-6 p-6 sm:p-8">
      <div className="flex flex-col gap-1.5 border-b border-border/60 pb-3">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {dict?.infoTitle || (isFa ? "راه‌های ارتباط مستقیم" : "Direct Channels")}
        </h2>
        {dict?.infoDescription && (
          <p className="text-sm leading-relaxed text-muted">{dict.infoDescription}</p>
        )}
      </div>

      <div className="flex flex-col gap-5">
        {/* Email Channel */}
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated text-primary shadow-sm">
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
              />
            </svg>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium text-muted">
              {dict?.emailChannelLabel || (isFa ? "آدرس ایمیل مستقیم" : "Direct Email")}
            </span>
            <a
              href={`mailto:${email}`}
              className="text-sm font-semibold text-foreground transition-colors hover:text-primary break-all"
            >
              {email}
            </a>
          </div>
        </div>

        {/* GitHub Channel */}
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-elevated text-secondary shadow-sm">
            <svg
              className="h-5 w-5 fill-current"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium text-muted">
              {dict?.githubChannelLabel || (isFa ? "مخزن کدها و فعالیت‌ها" : "GitHub Profile")}
            </span>
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-primary"
            >
              <span>mohamadMtj</span>
              <svg
                className="h-3.5 w-3.5 opacity-60"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </Card>
  );
}
