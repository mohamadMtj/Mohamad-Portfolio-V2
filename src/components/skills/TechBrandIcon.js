import { cn } from "@/lib/utils";

/**
 * Normalizes a skill/technology name or slug into a canonical lookup key.
 *
 * @param {string} value
 * @returns {string}
 */
function normalizeTechKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function resolveTechIconKey(name, slug = null) {
  const nameKey = normalizeTechKey(name);
  const slugKey = normalizeTechKey(slug);
  return nameKey || slugKey;
}

/**
 * Renders recognizable official SVG technology brand marks for the Technical Skills Showcase.
 * Falls back to a restrained typographic monogram when no brand mark exists (never random emojis).
 *
 * @param {Object} props
 * @param {string} props.name - Skill or technology name
 * @param {string|null} [props.slug] - Optional technology slug
 * @param {string} [props.className="h-10 w-10"]
 */
export function TechBrandIcon({ name, slug = null, className = "h-10 w-10" }) {
  const key = resolveTechIconKey(name, slug);

  switch (key) {
    case "python":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11.914 0C5.82 0 6.2 2.656 6.2 2.656l.007 2.752h5.814v.826H3.9S0 5.789 0 11.969c0 6.18 3.403 5.96 3.403 5.96h2.03v-2.867s-.109-3.403 3.35-3.403h5.766s3.24.052 3.24-3.133V3.188S18.282 0 11.914 0zM8.708 1.84a1.045 1.045 0 1 1 0 2.09 1.045 1.045 0 0 1 0-2.09z" />
          <path d="M12.086 24c6.094 0 5.714-2.656 5.714-2.656l-.007-2.752h-5.814v-.826h8.121S24 18.211 24 12.031c0-6.18-3.403-5.96-3.403-5.96h-2.03v2.867s.109 3.403-3.35 3.403H9.451s-3.24-.052-3.24 3.133v5.338S5.718 24 12.086 24zm3.206-1.84a1.045 1.045 0 1 1 0-2.09 1.045 1.045 0 0 1 0 2.09z" opacity="0.72" />
        </svg>
      );

    case "nextjs":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 0C5.373 0 0 5.373 0 12c0 6.627 5.373 12 12 12 2.41 0 4.652-.711 6.531-1.933L9.333 9.75v6.917H7.667V7.333h1.854l9.946 13.347A11.96 11.96 0 0 0 24 12c0-6.627-5.373-12-12-12zm4.667 14.333-1.667-2.25V7.333h1.667v7z" />
        </svg>
      );

    case "react":
    case "reactjs":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none" />
          <ellipse cx="12" cy="12" rx="10" ry="4" />
          <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
        </svg>
      );

    case "django":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11.146 0h3.924v18.166c-2.013.382-3.491.535-5.096.535-4.791 0-7.288-2.166-7.288-6.32 0-4.001 2.65-6.6 6.753-6.6.637 0 1.121.05 1.707.203V0zm0 9.143c-.459-.152-.84-.204-1.325-.204-1.988 0-3.134 1.224-3.134 3.365 0 2.09 1.096 3.237 3.109 3.237.433 0 .79-.025 1.35-.102V9.143zM21.314 6.064v9.098c0 3.135-.229 4.638-.917 5.937-.637 1.249-1.478 2.039-3.211 2.905l-3.644-1.733c1.733-.815 2.574-1.529 3.109-2.625.561-1.121.739-2.421.739-5.835V6.064h3.924zM17.39 0h3.924v4.026H17.39V0z" />
        </svg>
      );

    case "postgresql":
    case "postgres":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
          <ellipse cx="12" cy="6" rx="7.5" ry="3" />
          <path d="M4.5 6v6c0 1.657 3.358 3 7.5 3s7.5-1.343 7.5-3V6" />
          <path d="M4.5 12v6c0 1.657 3.358 3 7.5 3s7.5-1.343 7.5-3v-6" />
        </svg>
      );

    case "docker":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M13.983 11.078h2.119a.186.186 0 0 0 .186-.185V9.006a.186.186 0 0 0-.186-.186h-2.119a.185.185 0 0 0-.185.185v1.888c0 .102.083.185.185.185m-2.954-5.43h2.118a.186.186 0 0 0 .186-.186V3.574a.186.186 0 0 0-.186-.185h-2.118a.185.185 0 0 0-.185.185v1.888c0 .102.082.185.185.185m0 2.716h2.118a.187.187 0 0 0 .186-.186V6.29a.186.186 0 0 0-.186-.185h-2.118a.185.185 0 0 0-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.186.186 0 0 0 .184-.186V6.29a.185.185 0 0 0-.185-.185H8.1a.185.185 0 0 0-.185.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.186.186 0 0 0 .185-.186V6.29a.186.186 0 0 0-.185-.185H5.136a.186.186 0 0 0-.186.185v1.888c0 .102.084.185.186.185m5.893 2.715h2.118a.186.186 0 0 0 .186-.185V9.006a.186.186 0 0 0-.186-.186h-2.118a.185.185 0 0 0-.185.185v1.888c0 .102.082.185.185.185m-2.93 0h2.12a.185.185 0 0 0 .184-.185V9.006a.185.185 0 0 0-.184-.186h-2.12a.185.185 0 0 0-.184.185v1.888c0 .102.083.185.185.185m-2.964 0h2.119a.185.185 0 0 0 .185-.185V9.006a.185.185 0 0 0-.185-.186H5.136a.186.186 0 0 0-.186.186v1.887c0 .102.084.185.186.185m-2.92 0h2.12a.185.185 0 0 0 .184-.185V9.006a.185.185 0 0 0-.184-.186h-2.12a.186.186 0 0 0-.186.185v1.888c0 .102.084.185.186.185M23.763 9.89c-.065-.051-.672-.51-1.954-.51-.338.001-.676.03-1.01.087-.248-1.7-1.653-2.53-1.716-2.566l-.344-.199-.226.327c-.284.438-.49.922-.612 1.43-.23.97-.09 1.882.403 2.661-.595.332-1.55.413-1.744.42H.751a.751.751 0 0 0-.75.748 11.376 11.376 0 0 0 .692 4.062c.545 1.428 1.355 2.48 2.41 3.124 1.18.723 3.1 1.137 5.275 1.137a15.67 15.67 0 0 0 2.93-.285 12.14 12.14 0 0 0 3.743-1.366 10.61 10.61 0 0 0 2.535-2.156c1.196-1.385 1.91-2.905 2.31-4.188h.201c1.24 0 2.004-.497 2.426-1.017.285-.353.455-.76.506-1.186l.044-.295-.236-.186z" />
        </svg>
      );

    case "linux":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 9l3 3-3 3M13 15h4" />
        </svg>
      );

    case "computernetworking":
    case "networking":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" d="M3.6 9h16.8M3.6 15h16.8" />
          <ellipse cx="12" cy="12" rx="4" ry="9" />
        </svg>
      );

    case "git":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M23.546 10.93L13.067.452c-.604-.603-1.582-.603-2.188 0L8.708 2.627l2.76 2.76c.645-.215 1.379-.07 1.889.441.516.515.658 1.258.438 1.9l2.658 2.66c.645-.223 1.387-.078 1.9.435.721.72.721 1.884 0 2.604-.719.719-1.881.719-2.6 0-.539-.541-.674-1.337-.404-1.996L12.86 8.955v6.525c.176.086.342.203.488.348.713.721.713 1.883 0 2.6-.719.721-1.889.721-2.609 0-.719-.719-.719-1.879 0-2.598.182-.184.387-.323.609-.414V8.822c-.222-.09-.427-.229-.609-.414-.543-.544-.676-1.345-.4-2.007L7.636 3.697.45 10.881c-.603.606-.603 1.584 0 2.188l10.48 10.479c.604.604 1.582.604 2.186 0l10.43-10.43c.605-.603.605-1.582 0-2.188z" />
        </svg>
      );

    case "github":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
          />
        </svg>
      );

    case "fastapi":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 0C5.375 0 0 5.375 0 12c0 6.627 5.375 12 12 12 6.626 0 12-5.373 12-12 0-6.625-5.373-12-12-12zm-.624 21.62v-7.528H7.19L13.203 2.38v7.528h4.186L11.376 21.62z" />
        </svg>
      );

    case "tailwindcss":
    case "tailwind":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12.001 4.8c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624C13.666 10.618 15.027 12 18.001 12c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C16.337 6.182 14.976 4.8 12.001 4.8zm-6 7.2c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624 1.177 1.194 2.538 2.576 5.512 2.576 3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C10.337 13.382 8.976 12 6.001 12z" />
        </svg>
      );

    case "nodejs":
    case "node":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11.998 0a2.1 2.1 0 0 0-1.05.282L2.52 5.146A2.104 2.104 0 0 0 1.469 6.97v9.726c0 .75.401 1.445 1.05 1.823l8.429 4.865a2.104 2.104 0 0 0 2.104 0l8.427-4.865a2.104 2.104 0 0 0 1.052-1.823V6.97a2.104 2.104 0 0 0-1.052-1.824L13.05.282A2.1 2.1 0 0 0 11.998 0zm0 3.09a.75.75 0 0 1 .374.1l6.494 3.749a.75.75 0 0 1 .375.65v7.498a.75.75 0 0 1-.375.65l-6.494 3.75a.75.75 0 0 1-.749 0l-6.493-3.75a.75.75 0 0 1-.375-.65V7.59a.75.75 0 0 1 .375-.65l6.493-3.75a.75.75 0 0 1 .375-.1z" />
        </svg>
      );

    case "vite":
      return (
        <svg className={cn("fill-current", className)} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M22.88 3.237 12.677 21.48a.776.776 0 0 1-1.354 0L1.12 3.237a.776.776 0 0 1 .843-1.14l9.946 1.778a.776.776 0 0 0 .274 0l9.854-1.778a.776.776 0 0 1 .843 1.14zm-6.115-.126-5.222 1.023a.388.388 0 0 0-.311.358l-.32 5.411a.388.388 0 0 0 .474.4l1.454-.336a.388.388 0 0 1 .463.455l-.431 2.114a.388.388 0 0 0 .493.449l.897-.273a.388.388 0 0 1 .495.442l-.687 3.326c-.043.208.234.321.35.143l.077-.119 4.262-8.506a.388.388 0 0 0-.421-.555l-1.497.289a.388.388 0 0 1-.445-.49l.976-3.383a.388.388 0 0 0-.452-.496z" />
        </svg>
      );

    case "typescript":
    case "javascript": {
      const code = key === "typescript" ? "TS" : "JS";
      return (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-lg border border-current/30 font-mono text-base font-extrabold tracking-tighter",
            className
          )}
          aria-hidden="true"
        >
          {code}
        </span>
      );
    }

    default: {
      const initials = String(name || "?")
        .trim()
        .slice(0, 2)
        .toUpperCase();
      return (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-lg border border-current/25 font-mono text-sm font-bold tracking-tight",
            className
          )}
          aria-hidden="true"
        >
          {initials}
        </span>
      );
    }
  }
}

export default TechBrandIcon;
