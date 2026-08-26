/**
 * Tiny formatting helpers shared by stat cards, charts and Bangla numerals.
 * Locale-aware via Intl so no extra dependencies.
 */
import type { Locale } from "@/lib/i18n/types";

export function formatNumber(value: number, locale: Locale, opts?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US", {
    maximumFractionDigits: 2,
    ...opts,
  }).format(value);
}

export function formatBdt(value: number, locale: Locale): string {
  const formatted = formatNumber(value, locale, { maximumFractionDigits: 0 });
  return locale === "bn" ? `৳${formatted}` : `৳${formatted}`;
}

export function formatKwh(value: number, locale: Locale): string {
  return `${formatNumber(value, locale, { maximumFractionDigits: 2 })} kWh`;
}

export function formatPct(value: number, locale: Locale): string {
  return `${formatNumber(value, locale, { maximumFractionDigits: 1 })}%`;
}

export function formatHour(hour: number, locale: Locale): string {
  if (locale === "bn") {
    const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
    const toBn = (n: number) => n.toString().padStart(2, "0").split("").map((d) => bnDigits[+d] ?? d).join("");
    return `${toBn(hour)}:00`;
  }
  return `${hour.toString().padStart(2, "0")}:00`;
}

export function formatShortDate(iso: string, locale: Locale): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-US", {
    month: "short",
    day: "numeric",
  }).format(d);
}