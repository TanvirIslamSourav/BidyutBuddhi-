"use client";

import { Globe } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import type { Locale } from "@/lib/i18n/types";
import { cn } from "@/lib/cn";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, messages } = useLocale();
  const next: Locale = locale === "bn" ? "en" : "bn";
  const ariaLabel = next === "bn" ? messages.lang.switchToBn : messages.lang.switchToEn;
  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      className={cn(
        "inline-flex items-center gap-2 rounded-md border border-border bg-bg-subtle px-2.5 py-1 text-xs font-medium hover:bg-bg-subtle/70",
        className,
      )}
      aria-label={ariaLabel}
    >
      <Globe className="h-3.5 w-3.5" aria-hidden />
      {locale === "bn" ? "EN" : "বাংলা"}
    </button>
  );
}