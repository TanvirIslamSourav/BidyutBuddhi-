import { cookies } from "next/headers";
import { catalogs, defaultLocale, isLocale } from "./catalog";
import type { Locale, Messages } from "./types";

/** Server-side translator. Reads the `bb:locale` cookie set by the client. */
export async function getT(): Promise<{ t: Messages; locale: Locale }> {
  const c = await cookies();
  const stored = c.get("bb:locale")?.value;
  const locale: Locale = isLocale(stored) ? stored : defaultLocale;
  return { t: catalogs[locale], locale };
}