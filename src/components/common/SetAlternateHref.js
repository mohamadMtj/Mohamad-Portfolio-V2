"use client";

import { useEffect } from "react";
import { useLocaleOverride } from "@/context/LocaleOverrideContext";

/**
 * Client side-effect component mounted by dynamic detail pages to register
 * a specific alternate locale destination in the Header's LanguageSwitcher.
 *
 * Automatically restores the layout default upon unmount without clearing
 * overrides registered by newer incoming pages.
 *
 * @param {Object} props
 * @param {string|null} props.href - Alternate locale URL
 */
export function SetAlternateHref({ href }) {
  const { setAlternateHref } = useLocaleOverride();

  useEffect(() => {
    if (href !== undefined) {
      setAlternateHref(href);
    }

    return () => {
      setAlternateHref((current) => (current === href ? null : current));
    };
  }, [href, setAlternateHref]);

  return null;
}

export default SetAlternateHref;
