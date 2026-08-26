"use client";

import { Menu } from "lucide-react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { useLocale } from "@/lib/i18n/LocaleProvider";

export function Header({ onMenu }: { onMenu: () => void }) {
  const { messages } = useLocale();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-card/85 px-4 py-3 backdrop-blur md:px-6">
      <div className="flex items-center gap-2">
        <button
          onClick={onMenu}
          aria-label={messages.aria.openNav}
          className="rounded-md p-2 hover:bg-bg-subtle md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-medium md:hidden">BidyutBuddhi</span>
      </div>
      <div className="flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
    </header>
  );
}