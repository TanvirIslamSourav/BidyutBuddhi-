import type { Messages, Locale } from "./types";
import { bn } from "./bn";
import { en } from "./en";

export const catalogs: Record<Locale, Messages> = { bn, en };

/**
 * Default locale precedence (server-side):
 *   1. `BB_LOCALE` env var (run-time override)
 *   2. `bn` (Bangla-first product positioning)
 *
 * On the client, the LocaleProvider reads the `bb:locale` cookie / localStorage
 * and overrides this default.
 */
function envDefault(): Locale {
  const raw = (typeof process !== "undefined" && process.env?.BB_LOCALE) || "";
  return isLocale(raw) ? raw : "bn";
}

export const defaultLocale: Locale = envDefault();

export function t(locale: Locale): Messages {
  return catalogs[locale] ?? catalogs[defaultLocale];
}

export function isLocale(value: string | undefined): value is Locale {
  return value === "bn" || value === "en";
}

export { bn, en };
export type { Messages, Locale };