import { Container } from "@/components/ui/Container";
import { MotionFadeIn } from "@/components/motion";
import { buildGmailComposeUrl, sanitizePublicEmail } from "@/lib/email";
import { AboutStatsGrid } from "@/components/home/AboutStatsGrid";
import { cn } from "@/lib/utils";

/**
 * Coordinates (in a 800x400 equirectangular SVG viewBox) for known profile locations.
 * Only renders a location marker when an exact match exists for the CMS location.
 */
const KNOWN_LOCATION_COORDS = {
  gorgan: { x: 521, y: 118 },
  گرگان: { x: 521, y: 118 },
  tehran: { x: 514, y: 121 },
  تهران: { x: 514, y: 121 },
  iran: { x: 518, y: 126 },
  ایران: { x: 518, y: 126 },
};

function resolveLocationCoords(location) {
  if (!location || typeof location !== "string") return null;
  const normalized = location.trim().toLowerCase();
  for (const [key, coords] of Object.entries(KNOWN_LOCATION_COORDS)) {
    if (normalized.includes(key)) {
      return coords;
    }
  }
  return null;
}

/**
 * Low-opacity monochromatic dotted/continental world map SVG backdrop.
 * Purely decorative (`aria-hidden`), theme-aware via `currentColor`, with an
 * optional restrained glowing pin at verified CMS location coordinates.
 */
function DecorativeWorldMap({ markerCoords }) {
  return (
    <div
      className="pointer-events-none relative w-full select-none overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 800 380"
        fill="none"
        className="w-full h-auto text-text-secondary/20"
      >
        {/* Subtle latitude/longitude graticule */}
        <line x1="40" y1="190" x2="760" y2="190" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 6" opacity="0.5" />
        <line x1="400" y1="20" x2="400" y2="360" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 6" opacity="0.4" />

        {/* Simplified Monochromatic Continental Silhouettes (Dotted-Feel Geometry) */}
        <g fill="currentColor" opacity="0.65">
          {/* North America */}
          <path d="M98,62 L175,48 L242,68 L228,112 L195,135 L168,176 L146,184 L126,154 L94,118 Z" />
          {/* Greenland */}
          <path d="M262,24 L318,22 L308,58 L272,62 Z" />
          {/* South America */}
          <path d="M188,198 L238,208 L266,248 L244,306 L214,344 L194,308 L184,244 Z" />
          {/* Europe */}
          <path d="M366,58 L428,44 L466,64 L452,102 L408,112 L372,98 Z" />
          {/* Africa */}
          <path d="M368,128 L442,124 L478,168 L466,232 L434,296 L402,292 L386,230 L358,186 Z" />
          {/* Asia (including Middle East & Iran plateau) */}
          <path d="M466,60 L612,48 L692,84 L676,144 L628,178 L586,186 L552,158 L508,154 L472,126 Z" />
          {/* Southeast Asia & Japan accents */}
          <path d="M688,108 L704,98 L708,126 L690,132 Z" />
          <path d="M618,202 L652,208 L644,226 L614,218 Z" />
          {/* Australia */}
          <path d="M618,248 L696,246 L712,292 L674,316 L624,302 Z" />
        </g>

        {/* Restrained Glowing Location Marker (only if CMS location matches known coordinates) */}
        {markerCoords && (
          <g>
            <circle
              cx={markerCoords.x}
              cy={markerCoords.y}
              r="18"
              className="fill-accent/15"
            />
            <circle
              cx={markerCoords.x}
              cy={markerCoords.y}
              r="9"
              className="fill-accent/30"
            />
            <circle
              cx={markerCoords.x}
              cy={markerCoords.y}
              r="4"
              className="fill-accent"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Compact horizontal two-zone About Me section matching the visual reference structure.
 * Left zone (~45%): Eyebrow, bold two-line headline, constrained bio, real CMS stats row,
 * and optional Resume button (only when a valid resume URL exists).
 * Right zone (~55%): Subtle monochromatic world map backdrop, 4-row Personal Information card,
 * and typographic signature beneath.
 *
 * @param {Object} props
 * @param {Object} props.dict - Locale dictionary
 * @param {"fa"|"en"} [props.locale] - Active locale
 * @param {Object|null} [props.profile=null] - Published CMS profile summary
 * @param {Array<{value: number|string, label: string}>} [props.stats=[]] - Real computable CMS stats
 * @param {string|null} [props.resumeUrl=null] - Optional valid resume/CV URL
 */
export function AboutSection({
  dict,
  locale,
  profile = null,
  stats = [],
  resumeUrl = null,
}) {
  const about = dict?.home?.about;
  const resolvedLocale =
    locale || (dict?.languageSwitcher?.targetLocale === "fa" ? "en" : "fa");
  const isFa = resolvedLocale === "fa";

  const validEmail = sanitizePublicEmail(profile?.email);
  const gmailHref = buildGmailComposeUrl(validEmail);
  const markerCoords = resolveLocationCoords(profile?.location);
  const hasResume = typeof resumeUrl === "string" && resumeUrl.trim().length > 0;

  // Prefer CMS headline/bio if available, otherwise fall back to existing bilingual dictionary copy
  const headline = profile?.bio || about?.title || "";
  const introParagraph = about?.lead || about?.paragraph1 || "";

  const displayStats = Array.isArray(stats) ? stats.slice(0, 4) : [];

  const contactRows = [
    profile?.fullName
      ? {
          key: "name",
          label: isFa ? "نام" : "Name",
          value: profile.fullName,
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
            />
          ),
        }
      : null,
    validEmail
      ? {
          key: "email",
          label: isFa ? "ایمیل" : "Email",
          value: validEmail,
          href: gmailHref,
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
            />
          ),
        }
      : null,
    profile?.location
      ? {
          key: "location",
          label: isFa ? "موقعیت" : "Location",
          value: profile.location,
          icon: (
            <>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
              />
            </>
          ),
        }
      : null,
    typeof profile?.isAvailableForHire === "boolean"
      ? {
          key: "availability",
          label: isFa ? "وضعیت همکاری" : "Availability",
          value: profile.isAvailableForHire
            ? isFa
              ? "آماده همکاری و پروژه‌های جدید"
              : "Available for Work"
            : isFa
              ? "در حال حاضر مشغول"
              : "Currently Unavailable",
          isAvailable: profile.isAvailableForHire,
          icon: (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5"
            />
          ),
        }
      : null,
  ].filter(Boolean);

  return (
    <section
      id="about"
      className="relative overflow-x-clip border-t border-b border-border/60 py-14 sm:py-20 lg:py-24"
    >
      <Container className={cn(isFa && "font-fa")}>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[45fr_55fr] lg:items-center lg:gap-14">
          {/* LEFT ZONE (~45%): Introduction, Headline, Bio, Real Stats & Optional Resume */}
          <MotionFadeIn className="flex flex-col items-start gap-6 text-start">
            {/* 1. Small Section Eyebrow */}
            <div className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              <span
                className={cn(
                  "text-xs font-semibold text-accent",
                  isFa ? "font-fa" : "uppercase tracking-[0.22em]"
                )}
              >
                {about?.eyebrow || (isFa ? "درباره من" : "ABOUT ME")}
              </span>
            </div>

            {/* 2. Large, Bold Two-Line Headline from CMS */}
            {headline && (
              <h2
                className={cn(
                  "max-w-lg text-3xl font-bold tracking-tight text-foreground sm:text-4xl leading-[1.18]",
                  isFa ? "font-fa tracking-normal" : "font-editorial"
                )}
              >
                {headline}
              </h2>
            )}

            {/* 3. Constrained Short Introduction Paragraph */}
            {introParagraph && (
              <p
                className={cn(
                  "max-w-md text-sm leading-relaxed text-text-secondary sm:text-base",
                  isFa && "font-fa font-normal"
                )}
              >
                {introParagraph}
              </p>
            )}

            {/* 4. Real CMS Statistics Row */}
            <AboutStatsGrid stats={displayStats} isFa={isFa} />

            {/* 5. Resume Button (rendered ONLY if a valid resume URL exists in CMS/config) */}
            {hasResume && (
              <div className="pt-1">
                <a
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-accent/60 hover:bg-surface-elevated hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  <svg
                    className="h-4 w-4 text-accent"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                    />
                  </svg>
                  <span>{isFa ? "دریافت رزومه" : "Download Resume"}</span>
                </a>
              </div>
            )}
          </MotionFadeIn>

          {/* RIGHT ZONE (~55%): World Map Backdrop + Contact Card + Typographic Signature */}
          <MotionFadeIn delay={0.08} className="relative flex flex-col gap-5">
            {/* Decorative Monochromatic World Map Layer */}
            <div className="relative rounded-3xl border border-border/60 bg-surface/40 p-5 sm:p-7 overflow-hidden">
              <div className="pointer-events-none absolute inset-x-2 bottom-2 top-4 flex items-center justify-center opacity-80">
                <DecorativeWorldMap markerCoords={markerCoords} />
              </div>

              {/* Contact Information Card near the top */}
              {contactRows.length > 0 && (
                <div className="relative z-10 w-full max-w-md rounded-2xl border border-border/90 bg-surface-elevated/92 p-5 sm:p-6 shadow-sm backdrop-blur-md">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-x-5 sm:gap-y-4">
                    {contactRows.map((row) => (
                      <div key={row.key} className="flex items-start gap-2.5 min-w-0">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-surface text-accent">
                          <svg
                            className="h-3.5 w-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            aria-hidden="true"
                          >
                            {row.icon}
                          </svg>
                        </span>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-[11px] font-medium text-text-muted">
                            {row.label}
                          </span>
                          {row.href ? (
                            <a
                              href={row.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs sm:text-[13px] font-semibold text-foreground transition-colors hover:text-accent break-all rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                            >
                              {row.value}
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-foreground truncate">
                              {row.isAvailable && (
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="truncate">{row.value}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Typographic Signature beneath Contact Card */}
              {profile?.fullName && (
                <div className="relative z-10 mt-6 flex items-center justify-end gap-3 pt-2">
                  <span className="h-px w-10 bg-accent/60" aria-hidden="true" />
                  <p
                    className={cn(
                      "text-xl sm:text-2xl font-semibold text-foreground/85 select-none",
                      isFa ? "font-fa" : "font-editorial tracking-wide"
                    )}
                  >
                    {profile.fullName}
                  </p>
                </div>
              )}
            </div>
          </MotionFadeIn>
        </div>
      </Container>
    </section>
  );
}

export default AboutSection;
