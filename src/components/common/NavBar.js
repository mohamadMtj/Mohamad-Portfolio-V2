import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Desktop navigation bar rendering semantic navigation links.
 *
 * @param {Object} props
 * @param {Array<{href: string, label: string}>} [props.links=[]]
 * @param {string} [props.className=""]
 */
export function NavBar({ links = [], className = "" }) {
  if (!links.length) {
    return null;
  }

  return (
    <nav aria-label="Main Navigation" className={cn("hidden md:flex", className)}>
      <ul className="flex items-center gap-6">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="rounded-md px-1.5 py-1 text-sm font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default NavBar;
