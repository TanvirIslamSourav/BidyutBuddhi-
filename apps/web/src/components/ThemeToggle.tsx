"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme/ThemeProvider";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/cn";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const { messages } = useLocale();
  const label = theme === "dark" ? messages.theme.light : messages.theme.dark;
  const ariaLabel = theme === "dark" ? messages.theme.toggleToLight : messages.theme.toggleToDark;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-2 rounded-md border border-border bg-bg-subtle px-2.5 py-1 text-xs font-medium hover:bg-bg-subtle/70",
        className,
      )}
    >
      {theme === "dark" ? <Moon className="h-3.5 w-3.5" aria-hidden /> : <Sun className="h-3.5 w-3.5" aria-hidden />}
      {label}
    </button>
  );
}