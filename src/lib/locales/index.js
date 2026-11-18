import { fa } from "./fa";
import { en } from "./en";

const dictionaries = {
  fa,
  en,
};

/**
 * Returns static dictionary for the requested locale with safe fallback to Persian.
 *
 * @param {"fa"|"en"} [locale="fa"]
 * @returns {typeof fa}
 */
export function getDictionary(locale = "fa") {
  return dictionaries[locale] || dictionaries.fa;
}

export default getDictionary;
