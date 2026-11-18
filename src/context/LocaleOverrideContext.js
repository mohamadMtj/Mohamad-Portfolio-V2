"use client";

import { createContext, useContext, useState, useMemo } from "react";

const LocaleOverrideContext = createContext({
  alternateHref: null,
  setAlternateHref: () => {},
  defaultAlternateHref: null,
});

/**
 * Provider wrapping public layouts to allow dynamic child pages (e.g. project details)
 * to register a context-specific alternate locale URL for the sticky Header.
 *
 * @param {Object} props
 * @param {string} props.defaultAlternateHref - Default fallback (e.g. "/en" or "/")
 * @param {React.ReactNode} props.children
 */
export function LocaleOverrideProvider({ defaultAlternateHref, children }) {
  const [overrideHref, setOverrideHref] = useState(null);

  const value = useMemo(
    () => ({
      alternateHref: overrideHref || defaultAlternateHref,
      setAlternateHref: setOverrideHref,
      defaultAlternateHref,
    }),
    [overrideHref, defaultAlternateHref]
  );

  return (
    <LocaleOverrideContext.Provider value={value}>
      {children}
    </LocaleOverrideContext.Provider>
  );
}

/**
 * Hook to consume the active alternate locale URL.
 */
export function useLocaleOverride() {
  return useContext(LocaleOverrideContext);
}

export default LocaleOverrideContext;
