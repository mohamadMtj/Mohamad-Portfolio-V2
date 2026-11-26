import { revalidatePath } from "next/cache.js";

export const PUBLIC_PROJECT_STATIC_PATHS = Object.freeze([
  "/",
  "/en",
  "/projects",
  "/en/projects",
]);

/**
 * Wraps Next.js `revalidatePath` so tests can spy/stub cleanly while keeping
 * real App Router invalidation in production/dev.
 */
export const projectCacheRevalidator = {
  revalidatePath(targetPath) {
    return revalidatePath(targetPath);
  },
};

/**
 * Builds a deduplicated ordered list of public paths affected by a project mutation.
 *
 * @param {string|Array<string|null|undefined>|null|undefined} slugOrSlugs
 * @returns {Array<string>}
 */
export function buildProjectRevalidationPaths(slugOrSlugs) {
  const paths = new Set(PUBLIC_PROJECT_STATIC_PATHS);
  const rawList = Array.isArray(slugOrSlugs) ? slugOrSlugs : [slugOrSlugs];

  for (const rawSlug of rawList) {
    if (typeof rawSlug !== "string") continue;
    const cleanSlug = rawSlug.trim();
    if (!cleanSlug || cleanSlug.includes("/") || cleanSlug.includes("\\")) continue;
    paths.add(`/projects/${cleanSlug}`);
    paths.add(`/en/projects/${cleanSlug}`);
  }

  return Array.from(paths);
}

/**
 * Triggers Next.js App Router path revalidation after a successful DB mutation.
 * Safe when invoked outside Next.js request context (e.g. unit test runner).
 *
 * @param {string|Array<string|null|undefined>|null|undefined} slugOrSlugs
 * @param {(path: string) => any} [revalidateFn]
 * @returns {Array<string>} Paths targeted for revalidation
 */
export function revalidatePublicProjectPaths(
  slugOrSlugs,
  revalidateFn = projectCacheRevalidator.revalidatePath
) {
  const paths = buildProjectRevalidationPaths(slugOrSlugs);

  for (const targetPath of paths) {
    try {
      revalidateFn(targetPath);
    } catch (err) {
      if (err?.message?.includes("static generation store missing")) {
        continue;
      }
      console.error("[projects.revalidation] Failed to revalidate path:", targetPath, err?.message);
    }
  }

  return paths;
}
